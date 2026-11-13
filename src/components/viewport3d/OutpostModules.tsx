import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { OutpostStructureId } from '../../types/scientific';

interface OutpostModulesProps {
  selectedId: OutpostStructureId | null;
  onSelect: (id: OutpostStructureId) => void;
}

export const OutpostModules: React.FC<OutpostModulesProps> = ({ selectedId, onSelect }) => {
  const solarRotorRef = useRef<THREE.Group>(null);
  const greenhouseGlowRef = useRef<THREE.PointLight>(null);

  // Subtle continuous movement: solar arrays tracking azimuth, pulsing LED in greenhouse
  useFrame((state, delta) => {
    if (solarRotorRef.current) {
      solarRotorRef.current.rotation.y += delta * 0.05;
    }
    if (greenhouseGlowRef.current) {
      greenhouseGlowRef.current.intensity = 1.2 + Math.sin(state.clock.elapsedTime * 2) * 0.2;
    }
  });

  return (
    <group>
      {/* 1. PRIMARY INFLATABLE HABITAT CORE */}
      <group 
        position={[0, 0, 0]} 
        onClick={(e) => { e.stopPropagation(); onSelect('habitat_core'); }}
      >
        {/* Main Inflatable Torus/Dome - White Beta Cloth */}
        <mesh castShadow receiveShadow position={[0, 1.8, 0]}>
          <cylinderGeometry args={[4.2, 4.6, 2.6, 32]} />
          <meshStandardMaterial 
            color={selectedId === 'habitat_core' ? '#FFFFFF' : '#EAEFF5'} 
            roughness={0.4}
            metalness={0.1}
          />
        </mesh>
        {/* Top Dome Cap */}
        <mesh castShadow position={[0, 3.1, 0]}>
          <sphereGeometry args={[4.2, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial 
            color="#FFFFFF" 
            roughness={0.3}
          />
        </mesh>
        {/* Gold MLI Insulation Band */}
        <mesh position={[0, 1.8, 0]}>
          <cylinderGeometry args={[4.25, 4.25, 0.4, 32]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Airlock Tunnel */}
        <mesh castShadow position={[0, 0.9, 4.8]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.1, 1.1, 2.2, 16]} />
          <meshStandardMaterial color="#708294" metalness={0.5} roughness={0.5} />
        </mesh>
        {/* Selection Ring */}
        {selectedId === 'habitat_core' && (
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[5.2, 5.5, 32]} />
            <meshBasicMaterial color="#2E6DA4" side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {/* 2. VSAT SOLAR TOWER ARRAY */}
      <group 
        position={[-14, 0, -8]}
        onClick={(e) => { e.stopPropagation(); onSelect('solar_field'); }}
      >
        {/* Central Mast */}
        <mesh castShadow position={[0, 3.5, 0]}>
          <cylinderGeometry args={[0.3, 0.45, 7.0, 16]} />
          <meshStandardMaterial color="#8898A6" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Articulating Solar Wings (Tracking Azimuth) */}
        <group ref={solarRotorRef} position={[0, 4.8, 0]}>
          {/* Left Wing */}
          <mesh castShadow position={[-3.2, 0, 0]}>
            <boxGeometry args={[5.5, 4.2, 0.15]} />
            <meshStandardMaterial 
              color="#1B3B6F" 
              metalness={0.6} 
              roughness={0.2} 
            />
          </mesh>
          {/* Right Wing */}
          <mesh castShadow position={[3.2, 0, 0]}>
            <boxGeometry args={[5.5, 4.2, 0.15]} />
            <meshStandardMaterial 
              color="#1B3B6F" 
              metalness={0.6} 
              roughness={0.2} 
            />
          </mesh>
        </group>

        {/* Base Foundation */}
        <mesh receiveShadow position={[0, 0.25, 0]}>
          <cylinderGeometry args={[2.0, 2.4, 0.5, 8]} />
          <meshStandardMaterial color="#505F6E" roughness={0.8} />
        </mesh>

        {selectedId === 'solar_field' && (
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[4.0, 4.3, 32]} />
            <meshBasicMaterial color="#2E6DA4" side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {/* 3. HYDROPONIC GREENHOUSE DOME */}
      <group 
        position={[12, 0, -5]}
        onClick={(e) => { e.stopPropagation(); onSelect('greenhouse_dome'); }}
      >
        {/* Translucent Geodesic Dome */}
        <mesh castShadow position={[0, 1.8, 0]}>
          <sphereGeometry args={[3.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshPhysicalMaterial 
            color="#DCE8F5" 
            transmission={0.7} 
            opacity={1}
            transparent 
            roughness={0.2} 
            ior={1.4}
          />
        </mesh>

        {/* Interior LED Plant Growth Lighting */}
        <pointLight ref={greenhouseGlowRef} position={[0, 1.5, 0]} color="#4ADE80" intensity={1.5} distance={8} />

        {/* Interior Plant Racks (Visible inside) */}
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[2.2, 2.4, 0.8, 16]} />
          <meshStandardMaterial color="#2E7D5B" roughness={0.7} />
        </mesh>

        {/* Rim Foundation */}
        <mesh receiveShadow position={[0, 0.2, 0]}>
          <cylinderGeometry args={[3.4, 3.6, 0.4, 24]} />
          <meshStandardMaterial color="#7D8D9C" roughness={0.8} />
        </mesh>

        {selectedId === 'greenhouse_dome' && (
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[4.0, 4.3, 32]} />
            <meshBasicMaterial color="#2E6DA4" side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {/* 4. CRYOGENIC ISRU ICE SUBLIMATION PLANT */}
      <group 
        position={[-8, 0, 12]}
        onClick={(e) => { e.stopPropagation(); onSelect('isru_sublimator'); }}
      >
        {/* Processing Reactor Body */}
        <mesh castShadow position={[0, 1.6, 0]}>
          <boxGeometry args={[3.6, 2.8, 3.2]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Sublimation Vapor Condenser Columns */}
        <mesh castShadow position={[-1.2, 2.8, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 2.2, 16]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh castShadow position={[1.2, 2.8, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 2.2, 16]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Regolith Feed Hopper */}
        <mesh castShadow position={[0, 0.9, 2.1]} rotation={[Math.PI * 0.25, 0, 0]}>
          <cylinderGeometry args={[0.9, 0.4, 1.4, 16]} />
          <meshStandardMaterial color="#64748B" roughness={0.6} />
        </mesh>

        {selectedId === 'isru_sublimator' && (
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[3.5, 3.8, 32]} />
            <meshBasicMaterial color="#2E6DA4" side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {/* 5. REGOLITH STORM BUNKER & RFC CELL */}
      <group 
        position={[0, 0, -12]}
        onClick={(e) => { e.stopPropagation(); onSelect('radiation_bunker'); }}
      >
        {/* Compacted Regolith Berm Overburden */}
        <mesh receiveShadow position={[0, 1.2, 0]}>
          <sphereGeometry args={[4.5, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.4]} />
          <meshStandardMaterial color="#A3ABB0" roughness={0.98} />
        </mesh>
        {/* Heavy Blast Entrance Hatch */}
        <mesh castShadow position={[0, 0.7, 4.0]}>
          <boxGeometry args={[1.8, 1.4, 1.0]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
        </mesh>

        {selectedId === 'radiation_bunker' && (
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[5.0, 5.3, 32]} />
            <meshBasicMaterial color="#2E6DA4" side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {/* 6. PRESSURIZED SORTIE ROVER & DOCK */}
      <group 
        position={[10, 0, 8]}
        onClick={(e) => { e.stopPropagation(); onSelect('rover_dock'); }}
      >
        {/* Charging Pad */}
        <mesh receiveShadow position={[0, 0.1, 0]}>
          <boxGeometry args={[4.0, 0.2, 5.0]} />
          <meshStandardMaterial color="#475569" roughness={0.8} />
        </mesh>
        {/* Rover Body */}
        <mesh castShadow position={[0, 1.0, 0]}>
          <boxGeometry args={[2.2, 1.2, 3.2]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
        </mesh>
        {/* Cockpit Glass Canopy */}
        <mesh position={[0, 1.4, 0.8]}>
          <boxGeometry args={[1.8, 0.8, 1.4]} />
          <meshPhysicalMaterial color="#38BDF8" transmission={0.8} roughness={0.1} />
        </mesh>
        {/* Wheels (4) */}
        {[
          [-1.3, 0.5, 1.0],
          [1.3, 0.5, 1.0],
          [-1.3, 0.5, -1.0],
          [1.3, 0.5, -1.0]
        ].map((wPos, i) => (
          <mesh key={i} castShadow position={wPos as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.5, 0.5, 0.4, 16]} />
            <meshStandardMaterial color="#1E293B" roughness={0.9} />
          </mesh>
        ))}

        {selectedId === 'rover_dock' && (
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[3.2, 3.5, 32]} />
            <meshBasicMaterial color="#2E6DA4" side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
    </group>
  );
};
