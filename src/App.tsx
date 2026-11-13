import React, { useState } from 'react';
import { INITIAL_MISSION_STATE } from './data/initialMissionState';
import type { MissionState, OutpostStructureId } from './types/scientific';
import { TopStatusBar } from './components/workspace/TopStatusBar';
import { ObjectivesPanel } from './components/workspace/ObjectivesPanel';
import { InspectorPanel } from './components/workspace/InspectorPanel';
import { TimelineBar } from './components/workspace/TimelineBar';
import { OutpostCanvas } from './components/viewport3d/OutpostCanvas';
import { ResearchModal } from './components/research/ResearchModal';

export const App: React.FC = () => {
  const [mission, setMission] = useState<MissionState>(INITIAL_MISSION_STATE);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  // Handle structure selection
  const handleSelectStructure = (id: OutpostStructureId) => {
    setMission((prev) => ({
      ...prev,
      selectedStructureId: id
    }));
  };

  // Handle throttle adjustments
  const handleUpdateThrottling = (structureId: string, value: number) => {
    setMission((prev) => {
      const updatedStructures = { ...prev.structures };
      const struct = updatedStructures[structureId as OutpostStructureId];
      if (struct) {
        struct.controls.throttling = value;
      }
      return {
        ...prev,
        structures: updatedStructures
      };
    });
  };

  // Advance 24 hours (simulated day loop)
  const handleAdvanceDay = () => {
    setMission((prev) => {
      if (prev.currentDay >= prev.maxDays) return prev;
      const nextDay = prev.currentDay + 1;

      // Realistic illumination phase transitions for polar Shackleton rim
      let illumination = 100;
      let phase: MissionState['missionPhase'] = 'BASE_OPERATIONS';
      let alertMessage = 'Nominal polar daylight operations continue. Solar power positive.';

      if (nextDay >= 19 && nextDay <= 21) {
        illumination = 40;
        phase = 'BASE_OPERATIONS';
        alertMessage = 'Partial crater rim shadow reduces solar array yield to 40%. Non-essential systems throttled.';
      } else if (nextDay >= 22 && nextDay <= 26) {
        illumination = 0;
        phase = 'POLAR_SHADOW';
        alertMessage = 'Topographic shadow ingress (120-hour eclipse). Outpost running on 1,800 kWh Regenerative Fuel Cells!';
      } else if (nextDay >= 27) {
        illumination = 100;
        phase = 'EXPEDITION_WRAP';
        alertMessage = 'Sunlight returns to Shackleton Rim! Recharging RFC tanks.';
      }

      const newAlert = {
        id: `alert_day_${nextDay}`,
        day: nextDay,
        severity: (illumination === 0 ? 'warning' : 'info') as 'info' | 'warning',
        title: `Day ${nextDay} Ingress`,
        message: alertMessage,
        provenance: 'NASA DERIVED' as const
      };

      return {
        ...prev,
        currentDay: nextDay,
        missionPhase: phase,
        solarIllumination: {
          ...prev.solarIllumination,
          value: illumination
        },
        cumulativeDose: {
          ...prev.cumulativeDose,
          value: Number((prev.cumulativeDose.value + 0.12).toFixed(2))
        },
        alerts: [...prev.alerts, newAlert]
      };
    });
  };

  // Reset simulation
  const handleReset = () => {
    setMission(INITIAL_MISSION_STATE);
  };

  const selectedStructure = mission.selectedStructureId 
    ? mission.structures[mission.selectedStructureId] 
    : null;

  return (
    <div className="relative w-screen h-screen overflow-hidden flex flex-col p-3 gap-3 bg-[#F7F9FC]">
      {/* 1. Top Mission Status Bar */}
      <TopStatusBar 
        mission={mission} 
        onReset={handleReset} 
        onToggleLibrary={() => setIsLibraryOpen(true)} 
      />

      {/* 2. Unified Central Workspace (Left: Ops | Center: 3D Outpost | Right: Inspector) */}
      <main className="flex-1 flex gap-3 overflow-hidden min-h-0">
        {/* Left: Mission Objectives & Vitals */}
        <ObjectivesPanel 
          mission={mission} 
          onSelectStructure={handleSelectStructure} 
        />

        {/* Center: Interactive 3D Lunar Outpost Viewport */}
        <section className="flex-1 h-full min-w-0">
          <OutpostCanvas 
            selectedStructureId={mission.selectedStructureId} 
            onSelectStructure={handleSelectStructure} 
          />
        </section>

        {/* Right: Selected Structure Inspector HUD */}
        <InspectorPanel 
          structure={selectedStructure} 
          onUpdateThrottling={handleUpdateThrottling} 
        />
      </main>

      {/* 3. Bottom Timeline & 24-Hour Advance Bar */}
      <TimelineBar 
        mission={mission} 
        onAdvanceDay={handleAdvanceDay} 
      />

      {/* NASA Research Provenance Modal */}
      <ResearchModal 
        isOpen={isLibraryOpen} 
        onClose={() => setIsLibraryOpen(false)} 
      />
    </div>
  );
};

export default App;
