import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, GitBranch, X } from 'lucide-react';
import { PROJECT_IMAGES, PROJECTS } from '../data/portfolioData';
import type { ProjectCategory, ProjectItem } from '../data/types';
import { filterProjects } from '../lib/portfolio';

interface ProjectsModalProps {
  mode: 'closed' | 'all' | 'detail';
  selectedProject: ProjectItem | null;
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onBackToAll: () => void;
}

const FILTER_OPTIONS: readonly { value: ProjectCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'systems', label: 'Backend & Systems' },
  { value: 'ai-fullstack', label: 'AI & Full-Stack' },
  { value: 'client', label: 'Client Sites' },
];

export function ProjectsModal({
  mode,
  selectedProject,
  onClose,
  onSelectProject,
  onBackToAll,
}: ProjectsModalProps) {
  const [category, setCategory] = useState<ProjectCategory>('all');

  useEffect(() => {
    if (mode === 'closed') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, onClose]);

  if (mode === 'closed') return null;

  const filtered = filterProjects(PROJECTS, category);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === 'detail' && selectedProject
          ? `${selectedProject.title} project details`
          : 'All Projects Gallery'
      }
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#2B3440] border-2 border-white/25 shadow-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 mb-6">
          {mode === 'detail' ? (
            <button
              type="button"
              onClick={onBackToAll}
              className="inline-flex items-center gap-2 text-xs font-semibold text-white/90 hover:text-[#E0A93B] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Projects</span>
            </button>
          ) : (
            <h2 className="font-display text-lg sm:text-2xl text-white">
              All Projects
            </h2>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close projects modal"
            className="w-10 h-10 rounded-full bg-black/35 hover:bg-black/60 border border-white/30 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E0A93B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode === 'detail' && selectedProject ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 rounded-xl overflow-hidden bg-slate-950 border border-white/15 shadow-lg">
              <img
                src={PROJECT_IMAGES[selectedProject.imageKey]}
                alt={selectedProject.imageAlt}
                referrerPolicy="no-referrer"
                className="w-full aspect-[4/3] object-cover object-top"
              />
            </div>

            <div className="lg:col-span-6 bg-[#881115]/95 border border-white/15 rounded-xl p-6 space-y-4">
              <p className="text-xs font-medium text-amber-200/90">
                {selectedProject.categoryLabel}
              </p>
              <h3 className="font-display text-lg sm:text-xl text-[#E0A93B] leading-snug">
                {selectedProject.title}
              </h3>
              <p className="text-sm font-medium text-white">
                {selectedProject.tagline}
              </p>
              <p className="text-sm text-rose-50/95 leading-relaxed">
                {selectedProject.description}
              </p>

              <div className="pt-2 border-t border-white/15">
                <p className="text-xs font-semibold text-amber-200 mb-1.5">
                  Technology Stack
                </p>
                <p className="text-xs text-white/90 leading-relaxed">
                  {selectedProject.fullStack.join(' · ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {selectedProject.links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      link.kind === 'live'
                        ? 'bg-[#FACC15] hover:bg-[#EAB308] text-slate-950'
                        : 'bg-black/40 hover:bg-black/65 border border-white/25 text-white'
                    }`}
                  >
                    {link.kind === 'source' ? (
                      <GitBranch className="w-4 h-4" />
                    ) : (
                      <ExternalLink className="w-4 h-4" />
                    )}
                    <span>{link.label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            {/* Category Filter Bar */}
            <div
              role="group"
              aria-label="Filter projects by category"
              className="flex flex-wrap items-center gap-2 mb-6"
            >
              {FILTER_OPTIONS.map((opt) => {
                const active = category === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCategory(opt.value)}
                    aria-pressed={active}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#E0A93B] text-slate-950 shadow-sm'
                        : 'bg-black/30 text-white hover:bg-black/50 border border-white/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
              <span className="text-xs text-rose-100/85 ml-auto tabular-nums">
                Showing {filtered.length} of {PROJECTS.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((project) => (
                <article
                  key={project.id}
                  className="bg-[#881115]/95 border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    aria-label={`View ${project.title} details`}
                    className="aspect-[16/10] w-full bg-slate-950 overflow-hidden cursor-pointer block"
                  >
                    <img
                      src={PROJECT_IMAGES[project.imageKey]}
                      alt={project.imageAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-300"
                    />
                  </button>

                  <div className="p-4 flex-1 flex flex-col">
                    <h3 className="font-display text-xs sm:text-sm text-[#E0A93B] leading-snug">
                      {project.title}
                    </h3>
                    <p className="text-xs text-rose-50/90 mt-2 leading-relaxed flex-1">
                      {project.description}
                    </p>
                    <p className="text-[11px] text-amber-200/90 mt-3 font-medium">
                      {project.tags.join(' · ')}
                    </p>
                    <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProject(project)}
                        className="text-xs font-semibold text-white hover:text-[#E0A93B] cursor-pointer"
                      >
                        Inspect →
                      </button>
                      {project.links[0] && (
                        <a
                          href={project.links[0].href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-white"
                        >
                          <span>{project.links[0].label}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
