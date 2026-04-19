import React, { useRef, useMemo, useEffect } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import brainData from '../data/brain-points.json'

const PARTICLE_COUNT = 8000

/* ═══════════════════════════════════════════════
   GLSL Simplex 3D Noise (Ashima Arts / S. Gustavson)
   ═══════════════════════════════════════════════ */
const simplexNoise = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}

float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);

  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);

  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);

  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;

  i=mod289(i);
  vec4 p=permute(permute(permute(
    i.z+vec4(0.0,i1.z,i2.z,1.0))
    +i.y+vec4(0.0,i1.y,i2.y,1.0))
    +i.x+vec4(0.0,i1.x,i2.x,1.0));

  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;

  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);

  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);

  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));

  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;

  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);

  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;

  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`

/* ═══════════════════
   Vertex Shader
   ═══════════════════ */
const vertexShader = `
${simplexNoise}

attribute vec3 aPositionQuote;
attribute vec3 aPositionBrain;
attribute vec3 aNormal;
attribute float aRandom;
attribute float aFadeGroup;

uniform float uProgress;
uniform float uTime;
uniform float uSpread;
uniform float uFade;

varying float vOpacity;
varying float vFresnel;
varying float vDarkness;
varying float vPulse;

void main() {
  // 1. Morph between quote ↔ brain
  vec3 pos = mix(aPositionQuote, aPositionBrain, uProgress);

  // 2. Spread displacement during transitions
  float seed = aRandom * 137.0;
  vec3 spreadDir = vec3(
    snoise(vec3(seed, 1.5, 3.7)),
    snoise(vec3(3.7, seed, 1.5)),
    snoise(vec3(1.5, 3.7, seed))
  );
  spreadDir = normalize(spreadDir);
  pos += spreadDir * uSpread * (0.25 + aRandom * 0.75);

  // 3. Per-particle alive movement (always on, tiny range)
  float aliveAmt = 0.045 * (1.0 - uSpread * 0.25);
  float t = uTime;
  float nx = snoise(vec3(seed + t * 0.4, seed * 0.7 + 10.0, 0.0));
  float ny = snoise(vec3(0.0, seed + t * 0.35, seed * 0.3 + 20.0));
  float nz = snoise(vec3(seed * 0.5 + 30.0, 0.0, seed + t * 0.3));
  pos += vec3(nx, ny, nz) * aliveAmt;

  // 4. Opacity — 30% fade group
  vOpacity = aFadeGroup > 0.3 ? 1.0 : max(0.0, 1.0 - uFade);

  // ═══════════════════════════════════════════════════════
  // 5. FRESNEL — translucent glass effect
  //    Center-facing particles: dim + small (0.8px)
  //    Silhouette particles:   bright + large (2.5px)
  // ═══════════════════════════════════════════════════════
  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
  vec3 norm = normalize(aNormal);
  float facingRatio = abs(dot(viewDir, norm)); // 1 = facing cam, 0 = silhouette
  float fresnel = 1.0 - facingRatio;
  fresnel = pow(fresnel, 1.2);
  // Only active during brain shape
  vFresnel = fresnel * uProgress;

  // ═══════════════════════════════════════════════════════
  // 6. AMBIENT OCCLUSION — darken sulci grooves
  //    Normals that point away or are highly perpendicular
  //    to the view → deeper in a groove → darker
  //    Also use noise-based curvature approximation
  // ═══════════════════════════════════════════════════════
  // Curvature estimate: high-frequency noise at the brain position
  float curvatureNoise = snoise(aPositionBrain * 3.5) * 0.5 + 0.5;
  // Concavity: normals perpendicular to view are deeper in folds
  float concavity = 1.0 - facingRatio;
  // Combine: darker where perpendicular AND noisy curvature is high
  float aoFactor = concavity * 0.6 + curvatureNoise * 0.25;
  aoFactor = pow(aoFactor, 1.8); // sharpen the darkening
  // vDarkness: 0 = fully lit, 1 = dark sulcus
  vDarkness = clamp(aoFactor, 0.0, 1.0) * uProgress;

  // ═══════════════════════════════════════════════════════
  // 7. NEURAL PULSE — brightness wave, frontal→cerebellum
  //    Ripples along the X axis every 4 seconds
  //    Brain X range is roughly -1.75 to +1.75
  // ═══════════════════════════════════════════════════════
  float brainX = aPositionBrain.x;
  // Normalize brain X to 0..1 (frontal = 0, occipital = 1)
  float normalizedX = (brainX + 1.75) / 3.5;
  // Wave front: cycles every 4 seconds, travels from front to back
  float wavePhase = fract(uTime / 4.0);
  float waveDist = abs(normalizedX - wavePhase);
  // Wrap-around distance (so it loops smoothly)
  waveDist = min(waveDist, 1.0 - waveDist);
  // Gaussian pulse shape — narrow bright band
  float pulse = exp(-waveDist * waveDist * 60.0) * 0.45;
  // Only active during brain hold
  vPulse = pulse * uProgress;

  // ═══════════════════════════════════════════════════════
  // 8. POINT SIZE — translucent glass ramp 0.8→2.5px
  //    + random variation to break grid look
  // ═══════════════════════════════════════════════════════
  // Random seed variation: particles differ in size organically
  float randomSize = 0.7 + aRandom * 0.6; // 0.7 to 1.3 multiplier

  // When in quote mode, use original sizing
  float quoteSize = (1.6 + aRandom * 1.4);

  // When in brain mode: dim center = small, bright edge = large
  float brainSize = mix(0.8, 2.5, fresnel) * randomSize;

  // Pulse boosts size slightly
  brainSize += vPulse * 0.6;

  // Blend between quote and brain sizing based on progress
  gl_PointSize = mix(quoteSize, brainSize, uProgress);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`

/* ═══════════════════
   Fragment Shader
   ═══════════════════ */
const fragmentShader = `
varying float vOpacity;
varying float vFresnel;
varying float vDarkness;
varying float vPulse;

void main() {
  float dist = length(gl_PointCoord - vec2(0.5));
  if (dist > 0.5) discard;

  // Soft circular falloff
  float alpha = smoothstep(0.5, 0.05, dist) * vOpacity;

  // ── Base brightness: center dim, edges bright (translucent glass) ──
  // Facing-camera particles are dim (0.35), silhouette particles are bright (1.4)
  float baseBrightness = mix(0.35, 1.4, vFresnel);

  // ── Ambient Occlusion: darken sulci grooves ──
  float aoDarkening = 1.0 - vDarkness * 0.7; // sulci darken up to 70%

  // ── Neural pulse: warm highlight ripple ──
  // Slight blue-white tint shift on pulse
  vec3 pulseColor = vec3(0.85, 0.92, 1.0) * vPulse * 1.5;

  // ── Compose final color ──
  vec3 color = vec3(baseBrightness * aoDarkening) + pulseColor;

  // Additive blending means overlapping dots glow naturally
  gl_FragColor = vec4(color, alpha);
}
`

/* ═══════════════════════════════════
   Sample text positions from Canvas2D
   ═══════════════════════════════════ */
function sampleTextPositions(count) {
  const W = 800, H = 280
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, W, H)

  ctx.font = 'bold 43px Arial, Helvetica, sans-serif'
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const lines = ['"Success is where', 'preparation and', 'opportunity meet."']
  const lineH = 64
  const startY = (H - lines.length * lineH) / 2 + lineH / 2

  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, startY + i * lineH)
  })

  const data = ctx.getImageData(0, 0, W, H).data
  const pixels = []

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (data[(y * W + x) * 4] > 128) {
        pixels.push([
          (x / W - 0.5) * 10.0,        // map to -5..5 (~14% bigger)
          -(y / H - 0.5) * 4.4,         // map to -2.2..2.2, flip Y (~14% bigger)
          (Math.random() - 0.5) * 0.15  // tiny Z scatter
        ])
      }
    }
  }

  const positions = new Float32Array(count * 3)
  if (pixels.length === 0) {
    // fallback
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 6
      positions[i * 3 + 1] = (Math.random() - 0.5) * 3
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.2
    }
    return positions
  }

  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * pixels.length)
    positions[i * 3] = pixels[idx][0]
    positions[i * 3 + 1] = pixels[idx][1]
    positions[i * 3 + 2] = pixels[idx][2]
  }
  return positions
}

/* ═══════════════════════════════════════════════════════════════
   Brain positions from REAL FreeSurfer MRI brain model
   Surface-sampled with triangle-area weighting (MeshSurfaceSampler equiv.)
   Pre-processed from public/models/brain.obj → src/data/brain-points.json
   ═══════════════════════════════════════════════════════════════ */
function generateBrainData(count) {
  const srcPositions = brainData.positions
  const srcNormals = brainData.normals
  const totalPoints = srcPositions.length / 3
  const positions = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  const SCALE = 1.62 // 1.8 * 0.9 = 10% smaller

  // Rotation: -90° Z (brain faces down) + slight -0.25 X tilt
  const cosZ = Math.cos(-Math.PI / 2) // ~0
  const sinZ = Math.sin(-Math.PI / 2) // ~-1
  const cosX = Math.cos(-0.25)        // ~0.969
  const sinX = Math.sin(-0.25)        // ~-0.247

  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * totalPoints)
    // Original: negate X for side profile
    const ox = -srcPositions[idx * 3] * SCALE
    const oy =  srcPositions[idx * 3 + 1] * SCALE
    const oz =  srcPositions[idx * 3 + 2] * SCALE

    // Rotate around Z by -90°: x'=y, y'=-x
    const rx = oy
    const ry = -ox
    const rz = oz

    // Then rotate around X by -0.25: y''=y'*cosX - z'*sinX, z''=y'*sinX + z'*cosX
    positions[i * 3]     = rx
    positions[i * 3 + 1] = ry * cosX - rz * sinX
    positions[i * 3 + 2] = ry * sinX + rz * cosX

    // Same rotation for normals
    const nx = -srcNormals[idx * 3]
    const ny =  srcNormals[idx * 3 + 1]
    const nz =  srcNormals[idx * 3 + 2]
    const rnx = ny
    const rny = -nx
    const rnz = nz
    normals[i * 3]     = rnx
    normals[i * 3 + 1] = rny * cosX - rnz * sinX
    normals[i * 3 + 2] = rny * sinX + rnz * cosX
  }
  return { positions, normals }
}

/* ═══════════════════════════════════
   Particle System (Three.js Points)
   ═══════════════════════════════════ */
function ParticleSystem() {
  const pointsRef = useRef()

  const uniforms = useRef({
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uSpread: { value: 0 },
    uFade: { value: 0 },
  }).current

  const geometry = useMemo(() => {
    const quotePos = sampleTextPositions(PARTICLE_COUNT)
    const { positions: brainPos, normals: brainNormals } = generateBrainData(PARTICLE_COUNT)
    const randoms = new Float32Array(PARTICLE_COUNT)
    const fadeGroups = new Float32Array(PARTICLE_COUNT)

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      randoms[i] = Math.random()
      fadeGroups[i] = Math.random()
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(PARTICLE_COUNT * 3), 3))
    geo.setAttribute('aPositionQuote', new THREE.Float32BufferAttribute(quotePos, 3))
    geo.setAttribute('aPositionBrain', new THREE.Float32BufferAttribute(brainPos, 3))
    geo.setAttribute('aNormal', new THREE.Float32BufferAttribute(brainNormals, 3))
    geo.setAttribute('aRandom', new THREE.Float32BufferAttribute(randoms, 1))
    geo.setAttribute('aFadeGroup', new THREE.Float32BufferAttribute(fadeGroups, 1))
    return geo
  }, [])

  // GSAP infinite timeline
  useEffect(() => {
    const u = uniforms
    const tl = gsap.timeline({ repeat: -1, defaults: { ease: 'power2.inOut' } })

    // Phase 1 — Hold quote (4s)
    tl.to({}, { duration: 4 })

    // Phase 2 — Spread out (2.75s)
    tl.to(u.uSpread, { value: 2.2, duration: 2.75 })
    tl.to(u.uFade, { value: 1.0, duration: 2.75 }, '<')

    // Phase 3 — Form brain (3.5s)
    tl.to(u.uProgress, { value: 1.0, duration: 3.5 })
    tl.to(u.uSpread, { value: 0.0, duration: 3.5 }, '<')
    tl.to(u.uFade, { value: 0.0, duration: 3.5 }, '<')

    // Phase 4 — Hold brain (4s)
    tl.to({}, { duration: 4 })

    // Phase 5 — Spread out (2.75s)
    tl.to(u.uSpread, { value: 2.2, duration: 2.75 })
    tl.to(u.uFade, { value: 1.0, duration: 2.75 }, '<')

    // Phase 6 — Form quote (3.5s)
    tl.to(u.uProgress, { value: 0.0, duration: 3.5 })
    tl.to(u.uSpread, { value: 0.0, duration: 3.5 }, '<')
    tl.to(u.uFade, { value: 0.0, duration: 3.5 }, '<')

    return () => tl.kill()
  }, [uniforms])

  // Tick time uniform
  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.getElapsedTime()
  })

  return (
    <group position={[1.4, 0.35, 0]}>
    <points ref={pointsRef} frustumCulled={false} geometry={geometry}>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
    </group>
  )
}

/* ═══════════════════════
   Main Export
   ═══════════════════════ */
export default function ParticleMorph({ className = '' }) {
  return (
    <div className={`particle-morph-wrap ${className}`}>
      <Canvas
        camera={{ position: [0, 0, 8], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: false, alpha: false }}
        style={{ background: '#000' }}
      >
        <ParticleSystem />
      </Canvas>
    </div>
  )
}
