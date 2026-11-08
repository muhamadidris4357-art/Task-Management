import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, Float } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';

function PlantGeometry() {
  return (
    <>
      {/* Pot */}
      <mesh position={[0, -0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.6, 0.7, 32]} />
        <meshStandardMaterial color="#F472B6" roughness={0.3} metalness={0.2} />
      </mesh>
      {/* Soil */}
      <mesh position={[0, -0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.55, 0.25, 32]} />
        <meshStandardMaterial color="#4C1D95" roughness={0.8} />
      </mesh>
      {/* Stem */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow rotation={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 1.2, 12]} />
        <meshStandardMaterial color="#A855F7" roughness={0.4} metalness={0.1} />
      </mesh>
      {/* Leaves - different sizes and orientations */}
      <mesh position={[0.35, 0.95, 0.2]} castShadow receiveShadow rotation={[0.2, 0.5, -0.4]}>
        <sphereGeometry args={[0.25, 16, 16]} />
        <meshStandardMaterial color="#F472B6" roughness={0.2} emissive="#F472B6" emissiveIntensity={0.1} />
      </mesh>
      <mesh position={[-0.3, 0.85, -0.15]} castShadow receiveShadow rotation={[0.1, -0.3, 0.3]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#A855F7" roughness={0.2} emissive="#A855F7" emissiveIntensity={0.1} />
      </mesh>
      <mesh position={[0.2, 0.75, -0.25]} castShadow receiveShadow rotation={[-0.3, -0.2, -0.5]}>
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshStandardMaterial color="#F472B6" roughness={0.3} emissive="#F472B6" emissiveIntensity={0.08} />
      </mesh>
      <mesh position={[-0.15, 1.05, 0.3]} castShadow receiveShadow rotation={[-0.2, 0.6, 0.2]}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial color="#A855F7" roughness={0.2} emissive="#A855F7" emissiveIntensity={0.1} />
      </mesh>
      <mesh position={[0.4, 1.1, -0.1]} castShadow receiveShadow rotation={[0.4, 0.2, -0.3]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#F472B6" roughness={0.25} emissive="#F472B6" emissiveIntensity={0.09} />
      </mesh>
    </>
  );
}

function AnimatedPlant() {
  useFrame((state) => {
    // Gentle floating animation
    const t = state.clock.getElapsedTime();
    return null;
  });
  return <PlantGeometry />;
}

export default function Plant3D() {
  return (
    <Canvas shadows camera={{ position: [2.5, 2, 2.5], fov: 45 }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 5, 5]} intensity={1.2} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <pointLight position={[0, 3, 0]} intensity={0.8} color="#F472B6" distance={10} />
      <pointLight position={[3, 2, 3]} intensity={0.6} color="#A855F7" distance={8} />
      <Suspense fallback={null}>
        <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.4}>
          <AnimatedPlant />
        </Float>
      </Suspense>
      <ContactShadows opacity={0.4} scale={4} blur={2.5} far={4} />
      <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.5} maxPolarAngle={Math.PI / 2.2} />
      <Environment preset="sunset" />
    </Canvas>
  );
}
