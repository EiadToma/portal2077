'use client'
import React, { useEffect, useRef, useState, forwardRef } from 'react'
import { Canvas, useFrame, ThreeElements, useThree, useLoader } from '@react-three/fiber'
import { Physics, RigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { OrbitControls } from '@react-three/drei'

// --- Box mesh (unchanged, just for visuals)
const Box = forwardRef<THREE.Mesh, ThreeElements['mesh']>((props, ref) => {
  const [hovered, setHover] = useState(false)
  const [active, setActive] = useState(false)
  const meshRef = useRef<THREE.Mesh>(null!)

  return (
    <mesh
      {...props}
      ref={ref ?? meshRef}
      scale={active ? 1.5 : 1}
      onClick={() => setActive(!active)}
      onPointerOver={() => setHover(true)}
      onPointerOut={() => setHover(false)}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={hovered ? 'hotpink' : '#2f74c0'} />
    </mesh>
  )
})
Box.displayName = 'Box'

// --- World container (fixed collider)
function World(props: ThreeElements['mesh']) {
  const texture = useLoader(THREE.TextureLoader, 'grid_texture.png')
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <mesh {...props}>
        <boxGeometry args={[50, 1, 50]} />
        <meshStandardMaterial map={texture} />
      </mesh>
    </RigidBody>
  )
}

// --- Player movement using Rapier
function Player() {
  const bodyRef = useRef<any>(null)
  const inputVector = useRef(new THREE.Vector3())
  const velocity = useRef(new THREE.Vector3())
  const lerpFactor = 0.1

  // key listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case ' ' : inputVector.current.y += 5; break 
        case 'w': inputVector.current.z = -1; break
        case 's': inputVector.current.z = 1; break
        case 'a': inputVector.current.x = -1; break
        case 'd': inputVector.current.x = 1; break
      }
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'w':
        case 's': inputVector.current.z = 0; break
        case 'a':
        case 'd': inputVector.current.x = 0; break
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  useFrame((_, delta) => {
    if (!bodyRef.current) return

    // Smooth velocity (lerp to input)
    velocity.current.lerp(inputVector.current, lerpFactor)

    // scale movement speed
    const moveSpeed = 5
    const vel = {
      x: velocity.current.x * moveSpeed,
      y: bodyRef.current.linvel().y, // keep gravity
      z: velocity.current.z * moveSpeed,
    }

    // tell Rapier to set velocity
    bodyRef.current.setLinvel(vel, true)
  })

  return (
    <RigidBody ref={bodyRef} colliders="cuboid" mass={1} friction={1} restitution={0}>
      <Box />
    </RigidBody>
  )
}

// --- Camera follow
function CameraFollow({ targetRef }: { targetRef: React.RefObject<any> }) {
  const { camera } = useThree()

  useFrame(() => {
    if (targetRef.current) {
      const pos = targetRef.current.translation() // Rapier position
      const targetPos = new THREE.Vector3(pos.x, pos.y, pos.z)
      camera.position.lerp(
        new THREE.Vector3(targetPos.x, targetPos.y + 5, targetPos.z + 10),
        0.05
      )
      camera.lookAt(targetPos)
    }
  })

  return null
}

// --- Scene
export default function HomePage() {
  const playerRef = useRef<any>(null)

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Canvas style={{ width: '100%', height: '100%' }}>
        <Physics gravity={[0, -9.81, 0]}>
          <ambientLight intensity={0.5} />
          <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1} />
          <pointLight position={[-10, -10, -10]} intensity={1} />

          {/* Player with Rapier physics */}
          <Player ref={playerRef} />

          {/* Static world */}
          <World position={[0, -0.5, 0]} />

          {/* Camera follow */}
          <CameraFollow targetRef={playerRef} />

          <OrbitControls />
        </Physics>
      </Canvas>
    </div>
  )
}
