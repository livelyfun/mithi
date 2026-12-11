import { useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, FolderKanban } from 'lucide-react';
import { PROJECT_IMAGES, PROJECTS } from '../../data/portfolioData';
import { paginateItems, type ProjectItem } from '../../lib/gameWorld';
import {
  DistantHorizonHills,
  DriftingLeaves,
  FlowerIllustration,
  MountainIllustration,
  SwayingGrassTufts,
} from '../WorldArt';
import { StageGroundNav } from '../StageGroundNav';

interface ProjectsWorldProps {
  onNavigate: (index: number) => void;
  onSelectProject: (project: ProjectItem) => void;
  onOpenAllProjects: () => void;
  onInteract: () => void;
}

export function ProjectsWorld({
  onNavigate,
  onSelectProject,
  onOpenAllProjects,
  onInteract,
}: ProjectsWorldProps) {
  const [page, setPage] = useState(0);
  const { items, totalPages, currentPage } = paginateItems(PROJECTS, page, 3);

  const changePage = (nextPage: number) => {
    const wrapped = (nextPage + totalPages) % totalPages;
    setPage(wrapped);
    onInteract();
  };

  return (
    <section
      id="projects"
      aria-label="My Projects"
      className="relative w-full lg:w-screen shrink-0 min-h-screen lg:h-screen bg-stage-crimson flex items-center justify-center overflow-hidden px-4 sm:px-8 pt-20 pb-36"
    >
      {/* Background Scenery */}
      <DistantHorizonHills farColor="#7F1D1D" nearColor="#991B1B" opacity={0.42} />
      <DriftingLeaves tint="#FDBA74" accent="#FDE047" />
      <SwayingGrassTufts color="#14532D" highlight="#4ADE80" />
      <MountainIllustration className="hidden sm:block absolute bottom-9 left-[8%] lg:left-[15%] w-56 lg:w-72 opacity-90 z-10" />
      <FlowerIllustration className="hidden sm:block absolute bottom-9 right-[10%] lg:right-[14%] w-12 lg:w-14 z-10" />

      {/* Projects Content */}
      <div className="relative z-20 max-w-5xl w-full mx-auto -mt-8 lg:-mt-16">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-5">
          <div className="hidden sm:block w-36" aria-hidden="true" />
          <h2 className="font-pixel text-2xl sm:text-3xl lg:text-4xl text-white text-center drop-shadow-[0_3px_0_rgba(0,0,0,0.3)]">
            My Projects
          </h2>
          <div className="flex justify-end w-full sm:w-auto">
            <button
              type="button"
              onClick={onOpenAllProjects}
              className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-black/35 hover:bg-black/55 border-2 border-white/30 rounded-lg px-3.5 py-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
            >
              <FolderKanban className="w-4 h-4 text-[#FFE01B]" />
              <span>All Projects ({PROJECTS.length})</span>
            </button>
          </div>
        </div>

        <div
          role="region"
          aria-label="Featured projects slider"
          className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch"
        >
          {items.map((project) => {
            const primaryLink = project.links[0];
            return (
              <article
                key={project.id}
                className="bg-[#881115]/95 border-2 border-white/25 arcade-panel rounded-xl overflow-hidden flex flex-col hover:-translate-y-1 transition-transform duration-200"
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(project)}
                  aria-label={`Inspect details for ${project.title}`}
                  className="relative aspect-[16/10] w-full bg-slate-900 overflow-hidden block cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
                >
                  <img
                    src={PROJECT_IMAGES[project.imageKey]}
                    alt={project.imageAlt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                  />
                </button>

                <div className="p-5 flex-1 flex flex-col">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="text-left cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#FFE01B] rounded"
                  >
                    <h3 className="font-pixel text-sm sm:text-[15px] text-[#FFE01B] leading-snug group-hover:underline">
                      {project.title}
                    </h3>
                  </button>

                  <p className="text-xs sm:text-[13px] text-rose-50/95 mt-2.5 leading-relaxed flex-1 line-clamp-3">
                    {project.description}
                  </p>

                  <p className="text-xs text-amber-200/90 mt-3 font-medium">
                    {project.tags.join(' · ')}
                  </p>

                  <div className="mt-3.5 pt-3 border-t border-white/15 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectProject(project)}
                      className="text-xs font-semibold text-white hover:text-[#FFE01B] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
                    >
                      Details →
                    </button>

                    {primaryLink && (
                      <a
                        href={primaryLink.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-white transition-colors whitespace-nowrap"
                      >
                        <span>{primaryLink.label}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Pagination Controls */}
        <div className="flex items-center justify-center gap-4 mt-5">
          <button
            type="button"
            onClick={() => changePage(currentPage - 1)}
            aria-label="Previous projects page"
            className="w-8 h-8 rounded-full bg-black/25 hover:bg-black/45 border border-white/30 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div role="tablist" aria-label="Project pages" className="flex items-center gap-2">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const selected = idx === currentPage;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Go to project page ${idx + 1}`}
                  onClick={() => changePage(idx)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B] ${
                    selected
                      ? 'w-7 bg-white'
                      : 'w-2.5 bg-white/40 hover:bg-white/75'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => changePage(currentPage + 1)}
            aria-label="Next projects page"
            className="w-8 h-8 rounded-full bg-black/25 hover:bg-black/45 border border-white/30 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <StageGroundNav stageIndex={3} ground="grass" onNavigate={onNavigate} />
    </section>
  );
}
