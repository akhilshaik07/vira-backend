/**
 * Preprocess brain OBJ → compact JSON with surface-sampled positions.
 * Implements MeshSurfaceSampler logic: triangle-area-weighted random sampling.
 * Uses only RIGHT hemisphere for clean side-view silhouette.
 * Output: public/models/brain-points.json (~180KB for 15000 points)
 */

const fs = require('fs')
const path = require('path')

const OBJ_PATH = path.join(__dirname, '..', 'public', 'models', 'brain.obj')
const OUT_PATH = path.join(__dirname, '..', 'public', 'models', 'brain-points.json')

const SAMPLE_COUNT = 15000

// ─── Parse OBJ ───────────────────────────────────────────
const raw = fs.readFileSync(OBJ_PATH, 'utf-8')
const lines = raw.split('\n')

const allVerts = [] // [[x,y,z], ...]
const rhFaces = []  // [[i,j,k], ...] – right hemisphere only
let currentObj = ''

for (const line of lines) {
  const trimmed = line.trim()
  if (trimmed.startsWith('o ')) {
    currentObj = trimmed.slice(2)
  } else if (trimmed.startsWith('v ')) {
    const parts = trimmed.split(/\s+/)
    allVerts.push([+parts[1], +parts[2], +parts[3]])
  } else if (trimmed.startsWith('f ') && currentObj === 'rh.pial.asc') {
    // OBJ face indices are 1-based; may have vertex/texture/normal format
    const parts = trimmed.split(/\s+/).slice(1)
    const indices = parts.map(p => parseInt(p.split('/')[0]) - 1)
    if (indices.length === 3) {
      rhFaces.push(indices)
    } else if (indices.length === 4) {
      // Quad → two triangles
      rhFaces.push([indices[0], indices[1], indices[2]])
      rhFaces.push([indices[0], indices[2], indices[3]])
    }
  }
}

console.log(`Parsed: ${allVerts.length} vertices, ${rhFaces.length} RH faces`)

// ─── Compute triangle areas + cumulative distribution ────
function triArea(a, b, c) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2]
  const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2]
  const cx = aby * acz - abz * acy
  const cy = abz * acx - abx * acz
  const cz = abx * acy - aby * acx
  return 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz)
}

const areas = rhFaces.map(([i, j, k]) => triArea(allVerts[i], allVerts[j], allVerts[k]))
const totalArea = areas.reduce((s, a) => s + a, 0)

// Build cumulative distribution for weighted sampling
const cdf = new Float64Array(areas.length)
cdf[0] = areas[0] / totalArea
for (let i = 1; i < areas.length; i++) {
  cdf[i] = cdf[i - 1] + areas[i] / totalArea
}

console.log(`Total surface area: ${totalArea.toFixed(4)}, building CDF...`)

// ─── Compute face normals ────────────────────────────────
function faceNormal(a, b, c) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2]
  const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2]
  const nx = aby * acz - abz * acy
  const ny = abz * acx - abx * acz
  const nz = abx * acy - aby * acx
  const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
  return [nx / len, ny / len, nz / len]
}

// ─── Sample points on surface (MeshSurfaceSampler equivalent) ─
function sampleTriangle(a, b, c) {
  let u = Math.random()
  let v = Math.random()
  if (u + v > 1) { u = 1 - u; v = 1 - v }
  const w = 1 - u - v
  return [
    a[0] * w + b[0] * u + c[0] * v,
    a[1] * w + b[1] * u + c[1] * v,
    a[2] * w + b[2] * u + c[2] * v,
  ]
}

function pickTriangle() {
  const r = Math.random()
  let lo = 0, hi = cdf.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (cdf[mid] < r) lo = mid + 1
    else hi = mid
  }
  return lo
}

const sampled = []     // [[x, y, z], ...]
const normals = []     // [[nx, ny, nz], ...]
for (let i = 0; i < SAMPLE_COUNT; i++) {
  const fi = pickTriangle()
  const [ai, bi, ci] = rhFaces[fi]
  const pt = sampleTriangle(allVerts[ai], allVerts[bi], allVerts[ci])
  const nm = faceNormal(allVerts[ai], allVerts[bi], allVerts[ci])
  sampled.push(pt)
  normals.push(nm)
}

console.log(`Sampled ${sampled.length} surface points with normals`)

// ─── Remap for side-view: model coords → screen coords ──
// FreeSurfer convention: X=left-right, Y=posterior-anterior, Z=inferior-superior
// For side view we want: screen X = model Y (front-back), screen Y = model Z (up-down)
// screen Z = model X (depth, small for near-flat particle field)
// We remap and then center + scale

let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9
const remapped = sampled.map(([mx, my, mz], i) => {
  // Side view: Y → screenX, Z → screenY, X → screenZ
  const sx = my
  const sy = mz
  const sz = mx * 0.15 // flatten depth significantly
  if (sx < minX) minX = sx
  if (sx > maxX) maxX = sx
  if (sy < minY) minY = sy
  if (sy > maxY) maxY = sy
  
  // Remap normal the same way
  const [nmx, nmy, nmz] = normals[i]
  return { pos: [sx, sy, sz], norm: [nmy, nmz, nmx * 0.15] }
})

// Center and scale to fit ~3.5 × 3.0 units (matching our particle space)
const cx = (minX + maxX) / 2
const cy = (minY + maxY) / 2
const spanX = maxX - minX
const spanY = maxY - minY
const scale = 3.5 / Math.max(spanX, spanY) // fit into 3.5 unit box

// ─── Write compact JSON: { positions: [...], normals: [...] } ─
const flatPos = []
const flatNorm = []
for (const { pos, norm } of remapped) {
  flatPos.push(
    Math.round(((pos[0] - cx) * scale) * 10000) / 10000,
    Math.round(((pos[1] - cy) * scale) * 10000) / 10000,
    Math.round((pos[2] * scale) * 10000) / 10000
  )
  // Normalize the remapped normal
  const nl = Math.sqrt(norm[0] ** 2 + norm[1] ** 2 + norm[2] ** 2) || 1
  flatNorm.push(
    Math.round((norm[0] / nl) * 10000) / 10000,
    Math.round((norm[1] / nl) * 10000) / 10000,
    Math.round((norm[2] / nl) * 10000) / 10000
  )
}

fs.writeFileSync(OUT_PATH, JSON.stringify({ positions: flatPos, normals: flatNorm }))

const fileSize = fs.statSync(OUT_PATH).size
console.log(`Written: ${OUT_PATH}`)
console.log(`File size: ${(fileSize / 1024).toFixed(1)} KB`)
console.log(`Points: ${SAMPLE_COUNT}, Position floats: ${flatPos.length}, Normal floats: ${flatNorm.length}`)
