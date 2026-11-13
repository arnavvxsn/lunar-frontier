import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { INITIAL_MISSION_STATE_2, MISSION_EVENTS_DATABASE } from './data/initialMissionState';
import type { 
  MissionState, 
  OutpostStructureId, 
  ActiveDrawerSection, 
  MissionDecisionOption 
} from './types/scientific';

import { OutpostCanvas } from './components/viewport3d/OutpostCanvas';
import { MinimalTopNav } from './components/workspace2/MinimalTopNav';
import { FloatingTimeline } from './components/workspace2/FloatingTimeline';
import { FloatingInspector } from './components/workspace2/FloatingInspector';
import { NavigationDrawer } from './components/workspace2/NavigationDrawer';
import { EventDilemmaModal } from './components/workspace2/EventDilemmaModal';
import { MissionCompleteModal } from './components/workspace2/MissionCompleteModal';
import { ResearchModal } from './components/research/ResearchModal';

export const App: React.FC = () => {
  const [mission, setMission] = useState<MissionState>(INITIAL_MISSION_STATE_2);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<ActiveDrawerSection>('OVERVIEW');
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  // 1. Structure Selection (Camera zooms in Three.js and opens floating glass inspector)
  const handleSelectStructure = (id: OutpostStructureId) => {
    setMission((prev) => ({
      ...prev,
      selectedStructureId: id
    }));
  };

  const handleCloseInspector = () => {
    setMission((prev) => ({
      ...prev,
      selectedStructureId: null
    }));
  };

  // 2. Throttle adjustments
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

  // 3. Simulated Day Advancement (Game loop with events, battery discharge, and completion checks)
  const handleAdvanceDay = () => {
    setMission((prev) => {
      if (prev.currentDay >= prev.maxDays || prev.missionStatus !== 'IN_PROGRESS') {
        return prev;
      }

      const nextDay = prev.currentDay + 1;

      // Check if an event triggers on nextDay
      const triggeredEvent = MISSION_EVENTS_DATABASE.find(e => e.triggerDay === nextDay) || null;

      // Realistic resource calculation based on solar phase
      let energyDelta = 40; // Default surplus recharge during daylight (+40 kWh/day)
      let waterDelta = 20; // ISRU harvest (+20 L/day)

      if (nextDay >= 22 && nextDay <= 26) {
        // 5-day topographic night: solar array is 0, discharging fuel cell
        energyDelta = -280; // Survival draw: heaters + ECLSS
        waterDelta = -8; // ISRU offline, minor loss
      }

      const newEnergy = Math.max(0, Math.min(prev.maxEnergyKwh, prev.energyStorageKwh + energyDelta));
      const newWater = Math.max(0, prev.waterReserveLiters + waterDelta);

      // Check failure conditions
      let status: MissionState['missionStatus'] = prev.missionStatus;
      let failReason: string | undefined = undefined;

      if (newEnergy <= 0) {
        status = 'MISSION_FAILED';
        failReason = 'Power Grid Failure: Fuel cell reserves depleted during the 120-hour eclipse.';
      } else if (nextDay === 30) {
        status = 'COMPLETED_SUCCESS';
        confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
      }

      const newLogEntry = {
        id: `log_day_${nextDay}`,
        day: nextDay,
        title: nextDay >= 22 && nextDay <= 26 
          ? `Day ${nextDay}: Topographic Night Eclipse Active` 
          : `Day ${nextDay}: Nominal Operations Continued`,
        description: nextDay >= 22 && nextDay <= 26
          ? 'Sun occluded by crater rim. Outpost running smoothly on 1,800 kWh Regenerative Fuel Cells.'
          : 'High solar elevation; VSAT arrays generating +16.7 kW net surplus to charge storage tanks.',
        type: 'ALERT' as const,
        provenance: 'NASA DERIVED' as const
      };

      return {
        ...prev,
        currentDay: nextDay,
        energyStorageKwh: newEnergy,
        waterReserveLiters: newWater,
        sciencePoints: prev.sciencePoints + 15,
        missionStatus: status,
        failureReason: failReason,
        pendingEvent: triggeredEvent,
        log: [...prev.log, newLogEntry]
      };
    });
  };

  // 4. Resolve Decision Dilemma
  const handleSelectOption = (option: MissionDecisionOption) => {
    setMission((prev) => {
      const energyCost = option.costs.energyKwh || 0;
      const healthDelta = option.effects.healthDelta || 0;
      const scienceBonus = option.effects.sciencePoints || 0;
      const waterDelta = option.effects.waterDelta || 0;

      const updatedCrew = prev.crew.map(c => ({
        ...c,
        health: Math.max(0, Math.min(100, c.health + healthDelta))
      }));

      const newLog = {
        id: `decision_resolved_${Date.now()}`,
        day: prev.currentDay,
        title: `Strategic Decision: ${option.label}`,
        description: option.explanation,
        type: 'DECISION' as const,
        provenance: 'SIMULATED GAMEPLAY' as const
      };

      return {
        ...prev,
        energyStorageKwh: Math.max(0, prev.energyStorageKwh - energyCost),
        waterReserveLiters: prev.waterReserveLiters + waterDelta,
        sciencePoints: prev.sciencePoints + scienceBonus,
        crew: updatedCrew,
        pendingEvent: null, // Clear the modal
        log: [...prev.log, newLog]
      };
    });
  };

  // 5. Restart Mission
  const handleRestart = () => {
    setMission(INITIAL_MISSION_STATE_2);
  };

  const selectedStructure = mission.selectedStructureId 
    ? mission.structures[mission.selectedStructureId] 
    : null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#F5F7FA]">
      {/* 
        CRITICAL ARCHITECTURE REQUIREMENT:
        The Three.js Canvas is the DOM root of the scene and is NEVER conditionally unmounted.
        All navigation, inspectors, and modals float gracefully on top using VisionOS glass layers.
      */}
      <div className="absolute inset-0 z-0">
        <OutpostCanvas
          selectedStructureId={mission.selectedStructureId}
          onSelectStructure={handleSelectStructure}
        />
      </div>

      {/* Floating Minimalist Top Navigation */}
      <MinimalTopNav
        mission={mission}
        onOpenDrawer={() => setIsDrawerOpen(true)}
        onOpenLibrary={() => setIsLibraryOpen(true)}
        onReset={handleRestart}
      />

      {/* Floating Contextual Inspector (When 3D structure is clicked) */}
      <FloatingInspector
        structure={selectedStructure}
        onClose={handleCloseInspector}
        onUpdateThrottling={handleUpdateThrottling}
      />

      {/* Bottom Floating Timeline & 24-Hour Advance Controls */}
      <FloatingTimeline
        mission={mission}
        onAdvanceDay={handleAdvanceDay}
        onOpenLog={() => {
          setActiveSection('LOG');
          setIsDrawerOpen(true);
        }}
      />

      {/* Animated Navigation Drawer (Doesn't unmount the 3D canvas!) */}
      <NavigationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mission={mission}
        onSelectStructure={handleSelectStructure}
      />

      {/* Mission Event Decision Dilemma Modal */}
      <EventDilemmaModal
        event={mission.pendingEvent}
        onSelectOption={handleSelectOption}
      />

      {/* Mission Complete / Failed Scorecard Screen */}
      {mission.missionStatus !== 'IN_PROGRESS' && (
        <MissionCompleteModal
          mission={mission}
          onRestart={handleRestart}
        />
      )}

      {/* NASA Scientific Research & Provenance Modal */}
      <ResearchModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
      />
    </div>
  );
};

export default App;
