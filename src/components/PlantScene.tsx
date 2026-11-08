import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';

function Pot() {
  return (
    <group position={[0, -0.55, 0]}>
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.52, 0.38, 0.74, 64]} />
        <meshStandardMaterial color="#F2A6C3" roughness={0.5} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.5, 0.07, 24, 64]} />
        <meshStandardMaterial color="#F6B9D0" roughness={0.45} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.47, 0.47, 0.12, 64]} />
        <meshStandardMaterial color="#3A2418" roughness={0.95} />
      </mesh>
    </group>
  );
}

function makeLeafGeo(wMax: number, height: number, thickness: number) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(wMax * 0.9, height * 0.15, wMax * 0.6, height * 0.45);
  shape.quadraticCurveTo(wMax * 0.25, height * 0.75, 0, height);
  shape.quadraticCurveTo(-wMax * 0.25, height * 0.75, -wMax * 0.6, height * 0.45);
  shape.quadraticCurveTo(-wMax * 0.9, height * 0.15, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.4,
    bevelSize: thickness * 0.3,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geo.computeVertexNormals();
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

const leafGeos = [
  makeLeafGeo(0.16, 0.85, 0.06),
  makeLeafGeo(0.14, 0.72, 0.055),
  makeLeafGeo(0.12, 0.6, 0.05),
];

const COLORS = ['#8FAFD4', '#B8A9E8', '#F4A7C3', '#C9B8F0', '#9BB8D8', '#E8B4D0', '#A9C0E0', '#D4C4F0'];

const LEAVES = [
  { a: 0,    h: 0.16, r: 0.0,  height: 0.95, tilt: 0.05,  color: 0, geo: 0 },
  { a: 0.45, h: 0.13, r: 0.16, height: 0.82, tilt: 0.32,  color: 1, geo: 1 },
  { a: -0.45,h: 0.13, r: -0.16,height: 0.80, tilt: -0.32, color: 2, geo: 1 },
  { a: 1.0,  h: 0.11, r: 0.28, height: 0.70, tilt: 0.52,  color: 3, geo: 2 },
  { a: -1.0, h: 0.11, r: -0.28,height: 0.68, tilt: -0.52, color: 4, geo: 2 },
  { a: 1.6,  h: 0.09, r: 0.40, height: 0.58, tilt: 0.72,  color: 5, geo: 2 },
  { a: -1.6, h: 0.09, r: -0.40,height: 0.56, tilt: -0.72, color: 6, geo: 2 },
  { a: 2.2,  h: 0.07, r: 0.46, height: 0.48, tilt: 0.90,  color: 1, geo: 2 },
  { a: -2.2, h: 0.07, r: -0.46,height: 0.46, tilt: -0.90, color: 2, geo: 2 },
  { a: 0.8,  h: 0.22, r: 0.12, height: 0.75, tilt: 0.22,  color: 0, geo: 1 },
  { a: -0.8, h: 0.22, r: -0.12,height: 0.73, tilt: -0.22, color: 3, geo: 1 },
  { a: 2.9,  h: 0.06, r: 0.50, height: 0.40, tilt: 1.05,  color: 4, geo: 2 },
];

function Leaf({ geoIdx, color, position, rotation, scale, swayPhase, swayAmp }: any) {
  const ref = useRef<THREE.Mesh>(null);
  const baseRot = rotation;
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.getElapsedTime();
    ref.current.rotation.x = baseRot[0] + Math.sin(t * 0.9 + swayPhase) * swayAmp;
    ref.current.rotation.z = baseRot[2] + Math.cos(t * 0.7 + swayPhase) * swayAmp * 0.6;
  });
  return (
    <mesh ref={ref} position={position} rotation={rotation} scale={scale} castShadow receiveShadow geometry={leafGeos[geoIdx % leafGeos.length]}>
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.02} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Succulent() {
  return (
    <group position={[0, -0.2, 0]}>
      {LEAVES.map((l, i) => {
        const x = Math.sin(l.a) * l.r;
        const z = Math.cos(l.a) * l.r;
        return (
          <Leaf
            key={i}
            geoIdx={l.geo}
            color={COLORS[l.color]}
            position={[x, l.h, z]}
            rotation={[l.tilt, l.a, 0]}
            scale={[1, l.height, 1]}
            swayPhase={i * 0.7}
            swayAmp={0.025}
          />
        );
      })}
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshStandardMaterial color="#B8A9E8" roughness={0.4} />
      </mesh>
    </group>
  );
}

export default function PlantScene3D() {
  return (
    <Canvas shadows camera={{ position: [0, 0.6, 3.0], fov: 36 }} style={{ width: '100%', height: '100%' }}>
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 4]} intensity={1.0} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <pointLight position={[-2, 2, 2]} intensity={0.45} color="#F4A7C3" distance={6} />
      <pointLight position={[2, 3, 1]} intensity={0.4} color="#B8A9E8" distance={6} />
      <Pot />
      <Succulent />
      <ContactShadows opacity={0.4} scale={3} blur={2.5} far={3} position={[0, -0.95, 0]} />
    </Canvas>
  );
}
export { PlantScene3D as Plant3D };
