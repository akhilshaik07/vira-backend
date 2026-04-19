import React, { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'

/* ── Single morphing blob ── */
function AuraBlob({ color, position, scale = 1, speed = 0.6, distort = 0.4, volume = 0.5, phaseOffset = 0 }) {
  const mesh = useRef()

  const seed = useMemo(
    () => ({
      x: Math.random() * 200 - 100,
      y: Math.random() * 200 - 100,
      z: Math.random() * 200 - 100,
    }),
    []
  )

  useFrame(({ clock }) => {
    if (!mesh.current) return
    const t = clock.getElapsedTime() + phaseOffset

    /* Tight wandering — 30% of original range so blobs stay clustered */
    const r = 0.24 + volume * 0.3
    mesh.current.position.x =
      position[0] +
      Math.sin(t * 0.35 + seed.x) * r +
      Math.sin(t * 0.8 + seed.y) * r * 0.3
    mesh.current.position.y =
      position[1] +
      Math.cos(t * 0.45 + seed.y) * r * 0.7 +
      Math.cos(t * 0.9 + seed.x) * r * 0.25
    mesh.current.position.z =
      position[2] + Math.sin(t * 0.25 + seed.z) * 0.12

    /* Breathing pulse */
    const pulse = 1 + Math.sin(t * 1.6 + seed.x) * 0.12 * (0.6 + volume)
    mesh.current.scale.setScalar(scale * pulse)

    /* Slow rotation for more shape variety */
    mesh.current.rotation.x = Math.sin(t * 0.2 + seed.z) * 0.4
    mesh.current.rotation.z = Math.cos(t * 0.15 + seed.x) * 0.3
  })

  return (
    <mesh ref={mesh} position={position}>
      <sphereGeometry args={[1, 48, 48]} />
      <MeshDistortMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.35}
        transparent
        opacity={0.6 + volume * 0.15}
        distort={distort + volume * 0.3}
        speed={speed + volume * 2.5}
        roughness={0.15}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

/* ── Main component ── */
export default function FluidAura({ volume = 0.5, className = '' }) {
  const blobs = useMemo(
    () => [
      // Clustered together — small offsets so they overlap and blend
      { color: '#56CCF2', position: [-0.5, 0.2, 0],     scale: 1.05, speed: 1.8, distort: 0.45, phaseOffset: 0 },
      { color: '#BB6BD9', position: [0.45, -0.15, -0.1], scale: 1.1,  speed: 2.2, distort: 0.5,  phaseOffset: 2.1 },
      { color: '#F2A0C4', position: [0, 0.3, 0.15],     scale: 0.85, speed: 2.0, distort: 0.42, phaseOffset: 4.2 },
      { color: '#8B5CF6', position: [-0.25, -0.3, 0.05], scale: 0.9,  speed: 1.6, distort: 0.48, phaseOffset: 1.4 },
      { color: '#22D3EE', position: [0.3, 0.3, -0.08],  scale: 0.75, speed: 2.4, distort: 0.38, phaseOffset: 3.5 },
    ],
    []
  )

  return (
    <div className={`fluid-aura-wrap ${className}`}>
      <Canvas
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 0, 5.5], fov: 40 }}
        dpr={[1, 1.5]}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.4} />
        <pointLight position={[4, 3, 4]} intensity={1.5} color="#56CCF2" />
        <pointLight position={[-4, -3, 3]} intensity={1.0} color="#BB6BD9" />
        <pointLight position={[0, 2, 2]} intensity={0.6} color="#F2A0C4" />

        {blobs.map((b, i) => (
          <AuraBlob key={i} {...b} volume={volume} />
        ))}
      </Canvas>
    </div>
  )
}
