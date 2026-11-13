import React, { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { LunarSurface } from './LunarSurface';
import { OutpostModules } from './OutpostModules';
import type { OutpostStructureId } from '../../types/scientific';

interface OutpostCanvasProps {
  selectedStructureId: OutpostStructureId | null;
  onSelectStructure: (id: OutpostStructureId) => void;
}

const CAMERA_PRESETS: Record<OutpostStructureId, { target: [number, number, number]; pos: [number, number, number] }> = {
  habitat_core: { target: [0, 1.8, 0], pos: [11, 9, 14] },
  solar_field: { target: [-14, 3.5, -8], pos: [-6, 11, 4] },
  greenhouse_dome: { target: [12, 1.8, -5], pos: [18, 8, 7] },
  isru_sublimator: { target: [-8, 1.6, 12], pos: [-2, 8, 22] },
  radiation_bunker: { target: [0, 1.2, -12], pos: [8, 9, -2] },
  rover_dock: { target: [10, 1.0, 8], pos: [17, 6, 17] },
};

const DEFAULT_CAMERA_VIEW = { target: [0, 1.5, 0] as [number, number, number], pos: [24, 18, 30] as [number, number, number] };

// Smooth cinematic camera tracking controller
const CameraController: React.FC<{ selectedStructureId: OutpostStructureId | null }> = ({ selectedStructureId }) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);
  const targetConfig = selectedStructureId ? CAMERA_PRESETS[selectedStructureId] : DEFAULT_CAMERA_VIEW;

  useFrame((state, delta) => {
    if (!controlsRef.current) return;
    const factor = Math.min(1, delta * 3.5);

    // Smoothly interpolate orbit target
    controlsRef.current.target.x = THREE.MathUtils.lerp(controlsRef.current.target.x, targetConfig.target[0], factor);
    controlsRef.current.target.y = THREE.MathUtils.lerp(controlsRef.current.target.y, targetConfig.target[1], factor);
    controlsRef.current.target.z = THREE.MathUtils.lerp(controlsRef.current.target.z, targetConfig.target[2], factor);

    // Smoothly interpolate camera position
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetConfig.pos[0], factor);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetConfig.pos[1], factor);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetConfig.pos[2], factor);

    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={true}
      enableZoom={true}
      maxPolarAngle={Math.PI / 2 - 0.05} // Prevent camera from dipping underneath lunar surface
      minDistance={6}
      maxDistance={65}
      target={[0, 1.5, 0]}
    />
  );
};

export const OutpostCanvas: React.FC<OutpostCanvasProps> = ({ selectedStructureId, onSelectStructure }) => {
  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-inner border border-white/60 bg-[#EAF0F7]">
      {/* 3D WebGL Canvas */}
      <Canvas
        shadows
        camera={{ position: [24, 18, 30], fov: 42 }}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      >
        {/* Grazing Polar Sunlight (Elevation ~2.5°) */}
        <directionalLight
          castShadow
          position={[-40, 5, 20]} // Low angle creates long realistic lunar shadows
          intensity={2.4}
          color="#FFFFFF"
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-bias={-0.0001}
          shadow-camera-near={1}
          shadow-camera-far={100}
          shadow-camera-left={35}
          shadow-camera-right={-35}
          shadow-camera-top={35}
          shadow-camera-bottom={-35}
        />

        {/* Soft Earthshine / Polar Bounce Fill Light */}
        <ambientLight intensity={0.42} color="#DCE8F5" />
        <directionalLight position={[20, 20, -20]} intensity={0.32} color="#A9C7E8" />

        {/* Atmospheric / Horizon Softening Fog */}
        <fog attach="fog" args={['#EAF0F7', 45, 95]} />

        <Suspense fallback={null}>
          <LunarSurface />
          <OutpostModules 
            selectedId={selectedStructureId} 
            onSelect={onSelectStructure} 
          />
        </Suspense>

        {/* Smooth Lerping Camera Controller */}
        <CameraController selectedStructureId={selectedStructureId} />
      </Canvas>

      {/* Quick Camera Navigation Presets (Floating under Top Nav on left) */}
      <div className="absolute top-20 left-4 z-20 flex items-center gap-1 p-1.5 rounded-2xl glass-nav shadow-md border border-white/80 pointer-events-auto">
        <span className="text-[10px] font-mono font-bold uppercase text-[#6C849D] px-2">Focus:</span>
        <button
          onClick={() => onSelectStructure('habitat_core')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
            selectedStructureId === 'habitat_core' 
              ? 'bg-[#2A6496] text-white shadow-sm' 
              : 'text-[#183653] hover:bg-white/70'
          }`}
        >
          Hab
        </button>
        <button
          onClick={() => onSelectStructure('solar_field')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
            selectedStructureId === 'solar_field' 
              ? 'bg-[#2A6496] text-white shadow-sm' 
              : 'text-[#183653] hover:bg-white/70'
          }`}
        >
          Solar
        </button>
        <button
          onClick={() => onSelectStructure('greenhouse_dome')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
            selectedStructureId === 'greenhouse_dome' 
              ? 'bg-[#2A6496] text-white shadow-sm' 
              : 'text-[#183653] hover:bg-white/70'
          }`}
        >
          Greenhouse
        </button>
        <button
          onClick={() => onSelectStructure('isru_sublimator')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
            selectedStructureId === 'isru_sublimator' 
              ? 'bg-[#2A6496] text-white shadow-sm' 
              : 'text-[#183653] hover:bg-white/70'
          }`}
        >
          ISRU
        </button>
        <button
          onClick={() => onSelectStructure('radiation_bunker')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
            selectedStructureId === 'radiation_bunker' 
              ? 'bg-[#2A6496] text-white shadow-sm' 
              : 'text-[#183653] hover:bg-white/70'
          }`}
        >
          Bunker
        </button>
        <button
          onClick={() => onSelectStructure('rover_dock')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
            selectedStructureId === 'rover_dock' 
              ? 'bg-[#2A6496] text-white shadow-sm' 
              : 'text-[#183653] hover:bg-white/70'
          }`}
        >
          Rover
        </button>
      </div>
    </div>
  );
};
