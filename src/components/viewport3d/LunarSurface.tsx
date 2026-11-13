import React from 'react';

export const LunarSurface: React.FC = () => {
  return (
    <group>
      {/* Primary Lunar Ground Plane - High Albedo Moon Grey */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[120, 120, 64, 64]} />
        <meshStandardMaterial 
          color="#C8CDD0" 
          roughness={0.92}
          metalness={0.08}
        />
      </mesh>

      {/* South Pole Crater Rims / Topographic Mounds */}
      {/* Mound 1: Distant Shackleton Crater Rim */}
      <mesh receiveShadow position={[-25, 2, -28]}>
        <cylinderGeometry args={[22, 28, 4.5, 32]} />
        <meshStandardMaterial color="#BCC2C6" roughness={0.95} />
      </mesh>

      {/* Mound 2: Elevated Ridge */}
      <mesh receiveShadow position={[28, 1.5, -20]}>
        <cylinderGeometry args={[16, 22, 3.2, 24]} />
        <meshStandardMaterial color="#B0B6BA" roughness={0.95} />
      </mesh>

      {/* Small Lunar Craters (Procedural depressions) */}
      <mesh receiveShadow position={[6, 0.05, 12]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.5, 2.5, 24]} />
        <meshStandardMaterial color="#9FA6AB" roughness={0.98} />
      </mesh>

      <mesh receiveShadow position={[-16, 0.05, 4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.0, 3.2, 24]} />
        <meshStandardMaterial color="#9FA6AB" roughness={0.98} />
      </mesh>

      {/* Surface Rocks / Boulders */}
      {[
        [-5, 0.2, 8],
        [14, 0.3, -3],
        [-12, 0.25, -14],
        [4, 0.15, -10],
        [18, 0.4, 15]
      ].map((pos, idx) => (
        <mesh key={idx} castShadow receiveShadow position={pos as [number, number, number]}>
          <dodecahedronGeometry args={[0.35 + (idx % 3) * 0.15, 0]} />
          <meshStandardMaterial color="#8E959A" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
};
