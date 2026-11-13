import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { LunarSurface } from './LunarSurface';
import { OutpostModules } from './OutpostModules';
import type { OutpostStructureId } from '../../types/scientific';

interface OutpostCanvasProps {
  selectedStructureId: OutpostStructureId | null;
  onSelectStructure: (id: OutpostStructureId) => void;
}

export const OutpostCanvas: React.FC<OutpostCanvasProps> = ({ selectedStructureId, onSelectStructure }) => {
  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-inner border border-white/60 bg-[#EAF0F7]">
      {/* 3D WebGL Canvas */}
      <Canvas
        shadows
        camera={{ position: [24, 18, 30], fov: 42 }}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      >
        {/* Crisp Grazing Polar Sunlight (Elevation ~2.5°) */}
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
          shadow-camera-left={-30}
          shadow-camera-right={30}
          shadow-camera-top={30}
          shadow-camera-bottom={-30}
        />

        {/* Soft Earthshine / Polar Bounce Fill Light (Light Ice Blue) */}
        <ambientLight intensity={0.4} color="#DCE8F5" />
        <directionalLight position={[20, 20, -20]} intensity={0.3} color="#A9C7E8" />

        {/* Fog to soften horizon */}
        <fog attach="fog" args={['#EAF0F7', 45, 95]} />

        <Suspense fallback={null}>
          <LunarSurface />
          <OutpostModules 
            selectedId={selectedStructureId} 
            onSelect={onSelectStructure} 
          />
        </Suspense>

        {/* Interactive Controls */}
        <OrbitControls 
          enablePan={true}
          enableZoom={true}
          maxPolarAngle={Math.PI / 2 - 0.05} // Prevent camera clipping below lunar surface
          minDistance={10}
          maxDistance={65}
          target={[0, 1.5, 0]}
        />
      </Canvas>

      {/* Floating Viewport Overlay Guide (visionOS Style Pill) */}
      <div className="absolute top-4 left-4 pointer-events-none z-10 flex items-center gap-2">
        <span className="px-3 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-white/90 text-[11px] font-semibold text-[#183653] shadow-sm flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#2E7D5B] animate-pulse" />
          Interactive 3D Viewport • Drag to Orbit • Scroll to Zoom • Click Objects to Inspect
        </span>
      </div>

      {/* Quick Camera Reset / Preset Buttons */}
      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5">
        <button
          onClick={() => onSelectStructure('habitat_core')}
          className="px-2.5 py-1 rounded-lg bg-white/75 backdrop-blur-md border border-white text-[11px] font-bold text-[#183653] hover:bg-white shadow-sm transition-all"
        >
          Center Hab
        </button>
        <button
          onClick={() => onSelectStructure('solar_field')}
          className="px-2.5 py-1 rounded-lg bg-white/75 backdrop-blur-md border border-white text-[11px] font-bold text-[#183653] hover:bg-white shadow-sm transition-all"
        >
          Solar Array
        </button>
        <button
          onClick={() => onSelectStructure('isru_sublimator')}
          className="px-2.5 py-1 rounded-lg bg-white/75 backdrop-blur-md border border-white text-[11px] font-bold text-[#183653] hover:bg-white shadow-sm transition-all"
        >
          ISRU Plant
        </button>
      </div>
    </div>
  );
};
