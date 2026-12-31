import { useCallback, useEffect, useRef, useState } from 'react';
import { STATIONS, type StationId } from './lib/cameraPath';
import { soundscape } from './lib/soundscape';
import type { ProjectItem } from './data/types';
import { IslandCanvas } from './scene/IslandCanvas';
import { StationOverlay } from './components/sections/StationOverlay';
import { ProjectsModal } from './components/ProjectsModal';

export function App() {
  const progressRef = useRef(0);
  const [activeStation, setActiveStation] = useState(0);
  const [night, setNight] = useState(false);
  const [exploreMode, setExploreMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [selectedJourneyId, setSelectedJourneyId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<'closed' | 'all' | 'detail'>('closed');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  useEffect(() => {
    const updateProgress = () => {
      if (exploreMode) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressRef.current = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [exploreMode]);

  useEffect(() => {
    soundscape.updateAmbience(night, activeStation === 3);
  }, [night, activeStation]);

  const jumpToStation = useCallback((index: number) => {
    soundscape.playClick();
    setExploreMode(false);
    const clamped = Math.min(Math.max(index, 0), STATIONS.length - 1);
    const section = document.getElementById(`section-${STATIONS[clamped].id}`);
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleNavigateSection = useCallback(
    (sectionId: StationId) => {
      const idx = STATIONS.findIndex((s) => s.id === sectionId);
      if (idx >= 0) jumpToStation(idx);
    },
    [jumpToStation]
  );

  const handleToggleNight = useCallback(() => {
    setNight((prev) => {
      const next = !prev;
      soundscape.playTheme(next);
      return next;
    });
  }, []);

  const handleToggleExplore = useCallback(() => {
    soundscape.playClick();
    setExploreMode((prev) => !prev);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundscape.setEnabled(next, night);
      return next;
    });
  }, [night]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalMode !== 'closed') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'e' || e.key === 'E') {
        handleToggleExplore();
        return;
      }
      if (exploreMode) {
        if (e.key === 'Escape') setExploreMode(false);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        jumpToStation(activeStation + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        jumpToStation(activeStation - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeStation, exploreMode, handleToggleExplore, jumpToStation, modalMode]);

  const handleOpenAllProjects = useCallback(() => {
    soundscape.playClick();
    setSelectedProject(null);
    setModalMode('all');
  }, []);

  const handleSelectProject = useCallback((project: ProjectItem) => {
    setSelectedProject(project);
    setModalMode('detail');
  }, []);

  const handleCloseModal = useCallback(() => {
    soundscape.playClick();
    setModalMode('closed');
    setSelectedProject(null);
  }, []);

  return (
    <div className="relative min-h-screen text-[#F4EFE6]">
      <IslandCanvas
        night={night}
        exploreMode={exploreMode}
        progressRef={progressRef}
        onActiveStationChange={setActiveStation}
        onHoverLabel={setHoverLabel}
        onSelectProject={handleSelectProject}
        onSelectSkill={setSelectedSkillId}
        onSelectJourney={setSelectedJourneyId}
        onNavigateSection={handleNavigateSection}
        onChime={() => soundscape.playChime()}
        onDing={() => soundscape.playDing()}
      />

      <StationOverlay
        activeStation={activeStation}
        night={night}
        exploreMode={exploreMode}
        soundEnabled={soundEnabled}
        hoverLabel={hoverLabel}
        selectedSkillId={selectedSkillId}
        selectedJourneyId={selectedJourneyId}
        onToggleNight={handleToggleNight}
        onToggleExplore={handleToggleExplore}
        onToggleSound={handleToggleSound}
        onJumpToStation={jumpToStation}
        onOpenAllProjects={handleOpenAllProjects}
        onSelectProject={handleSelectProject}
        onSelectSkill={setSelectedSkillId}
        onSelectJourney={setSelectedJourneyId}
      />

      <ProjectsModal
        mode={modalMode}
        selectedProject={selectedProject}
        onClose={handleCloseModal}
        onSelectProject={handleSelectProject}
        onBackToAll={handleOpenAllProjects}
      />
    </div>
  );
}
