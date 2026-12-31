import { useState, type FormEvent } from 'react';
import {
  ArrowDown,
  Compass,
  Download,
  ExternalLink,
  FolderKanban,
  GitBranch,
  Globe,
  Mail,
  MapPin,
  Moon,
  Phone,
  Send,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  JOURNEY_SLIDES,
  PROFILE_INFO,
  PROJECTS,
  SERVICE_SLIDES,
  SHIPPED_LIVE_SITES,
  SKILL_GROUPS,
} from '../../data/portfolioData';
import type { ProjectItem } from '../../data/types';
import { STATIONS, type StationId } from '../../lib/cameraPath';
import { validateContactForm } from '../../lib/portfolio';

interface StationOverlayProps {
  activeStation: number;
  night: boolean;
  exploreMode: boolean;
  soundEnabled: boolean;
  hoverLabel: string | null;
  selectedSkillId: string | null;
  selectedJourneyId: string | null;
  onToggleNight: () => void;
  onToggleExplore: () => void;
  onToggleSound: () => void;
  onJumpToStation: (index: number) => void;
  onOpenAllProjects: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onSelectSkill: (id: string) => void;
  onSelectJourney: (id: string) => void;
}

const cardBase = (night: boolean) =>
  night
    ? 'bg-[#141B2D]/78 border-[#E8DCC8]/18 text-[#F4EFE6]'
    : 'bg-[#1C2433]/72 border-[#F4EFE6]/25 text-[#F4EFE6]';

export function StationOverlay({
  activeStation,
  night,
  exploreMode,
  soundEnabled,
  hoverLabel,
  selectedSkillId,
  selectedJourneyId,
  onToggleNight,
  onToggleExplore,
  onToggleSound,
  onJumpToStation,
  onOpenAllProjects,
  onSelectProject,
  onSelectSkill,
  onSelectJourney,
}: StationOverlayProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [formErrors, setFormErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  const [sentNote, setSentNote] = useState(false);

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateContactForm({ name, email, message });
    setFormErrors(res.errors);
    if (!res.isValid) {
      setSentNote(false);
      return;
    }
    const subject = encodeURIComponent(`Portfolio inquiry from ${name.trim()}`);
    const body = encodeURIComponent(`${message.trim()}\n\n— ${name.trim()} (${email.trim()})`);
    window.location.href = `mailto:${PROFILE_INFO.email}?subject=${subject}&body=${body}`;
    setSentNote(true);
  };

  const jumpById = (id: StationId) => {
    const idx = STATIONS.findIndex((s) => s.id === id);
    if (idx >= 0) onJumpToStation(idx);
  };

  return (
    <>
      {/* Fixed Top Navigation */}
      <header className="fixed top-0 inset-x-0 z-30 px-4 sm:px-6 py-3 pointer-events-none">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => jumpById('hero')}
            className="pointer-events-auto px-3.5 py-2 rounded-full bg-[#141B2D]/75 backdrop-blur-md border border-[#E8DCC8]/20 text-[#F4EFE6] text-xs sm:text-sm font-display tracking-wide hover:border-[#E0A93B]/60 transition cursor-pointer"
          >
            {PROFILE_INFO.shortName} · <span className="text-[#E0A93B]">Himalayan Terrace</span>
          </button>

          <nav
            aria-label="Portfolio stations"
            className="hidden lg:flex pointer-events-auto items-center gap-1 px-2 py-1.5 rounded-full bg-[#141B2D]/72 backdrop-blur-md border border-[#E8DCC8]/18"
          >
            {STATIONS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onJumpToStation(idx)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                  activeStation === idx
                    ? 'bg-[#E0A93B] text-[#141B2D]'
                    : 'text-[#E8DCC8]/80 hover:text-white hover:bg-white/10'
                }`}
              >
                {s.shortLabel}
              </button>
            ))}
          </nav>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleExplore}
              aria-label={exploreMode ? 'Exit Explore 3D mode' : 'Enter Explore 3D mode'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full backdrop-blur-md border text-xs font-medium transition cursor-pointer ${
                exploreMode
                  ? 'bg-[#E0A93B] border-[#F2C230] text-[#141B2D]'
                  : 'bg-[#141B2D]/75 border-[#E8DCC8]/20 text-[#F4EFE6] hover:border-[#E0A93B]/60'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{exploreMode ? 'Exit' : 'Explore'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className={`inline-flex items-center justify-center w-8 h-8 rounded-full backdrop-blur-md border transition cursor-pointer ${
                soundEnabled
                  ? 'bg-[#E0A93B]/25 border-[#E0A93B] text-[#F2C230]'
                  : 'bg-[#141B2D]/75 border-[#E8DCC8]/20 text-[#E8DCC8]/80 hover:border-[#E0A93B]/60'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onToggleNight}
              aria-label={night ? 'Switch to Dawn mode' : 'Switch to Night mode'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#141B2D]/75 backdrop-blur-md border border-[#E8DCC8]/20 text-[#F4EFE6] text-xs font-medium hover:border-[#E0A93B]/60 transition cursor-pointer"
            >
              {night ? <Sun className="w-3.5 h-3.5 text-[#F2C230]" /> : <Moon className="w-3.5 h-3.5 text-[#9DB4FF]" />}
              <span>{night ? 'Dawn' : 'Night'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Explore Mode Bottom Bar */}
      {exploreMode && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2 rounded-full bg-[#141B2D]/85 backdrop-blur-md border border-[#E0A93B]/50 text-[#F4EFE6] text-xs shadow-2xl">
          <span>Drag to orbit · Scroll to zoom · Click any landmark</span>
          <button
            type="button"
            onClick={onToggleExplore}
            className="px-3 py-1 rounded-full bg-[#E0A93B] text-[#141B2D] font-semibold hover:bg-[#F2C230] transition cursor-pointer"
          >
            Exit
          </button>
        </div>
      )}

      {/* Live 3D Hover Tooltip */}
      {hoverLabel && !exploreMode && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4 py-2 rounded-full bg-[#141B2D]/88 backdrop-blur-md border border-[#E0A93B]/50 text-[#F4EFE6] text-xs font-medium shadow-xl"
        >
          {hoverLabel}
        </div>
      )}

      {/* Scroll-Driven Sections */}
      <main className={`relative z-10 pointer-events-none transition-opacity duration-300 ${exploreMode ? 'opacity-0' : 'opacity-100'}`}>
        {/* 0: Hero */}
        <section
          id="section-hero"
          className="min-h-screen flex flex-col justify-between px-6 pt-24 pb-10 max-w-7xl mx-auto"
        >
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.22em] text-[#141B2D] font-semibold mb-2 drop-shadow-sm">
              {night ? (
                <span className="text-[#E0A93B]">Biratnagar, Nepal · Under the Himalayan Sky</span>
              ) : (
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#141B2D]/65 text-[#F2C230] backdrop-blur-sm">
                  Biratnagar, Nepal · Eastern Himalaya
                </span>
              )}
            </p>
            <h1
              className={`font-display text-4xl sm:text-6xl font-semibold leading-tight ${
                night ? 'text-[#F4EFE6]' : 'text-[#141B2D]'
              } drop-shadow`}
            >
              {PROFILE_INFO.fullName}
            </h1>
            <p
              className={`mt-2 text-base sm:text-lg font-medium ${
                night ? 'text-[#E8DCC8]' : 'text-[#2B3440]'
              }`}
            >
              {PROFILE_INFO.role} · {PROFILE_INFO.subRole}
            </p>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <p
              className={`pointer-events-auto max-w-md text-sm leading-relaxed px-4 py-3 rounded-xl backdrop-blur-md border ${cardBase(
                night
              )}`}
            >
              {PROFILE_INFO.heroLead}
            </p>
            <button
              type="button"
              onClick={() => jumpById('about')}
              className="pointer-events-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E0A93B] text-[#141B2D] font-semibold text-xs sm:text-sm shadow-lg hover:bg-[#F2C230] transition cursor-pointer"
            >
              Scroll to climb <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* 1: About & Services (Chiya Pasal) */}
        <section
          id="section-about"
          className="min-h-[115vh] flex items-center px-6 py-20 max-w-7xl mx-auto"
        >
          <div className={`pointer-events-auto max-w-md w-full rounded-2xl backdrop-blur-md border p-6 shadow-2xl ${cardBase(night)}`}>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#E0A93B] font-semibold mb-1">
              Stop 01 · Chiya Pasal
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-3">
              About &amp; Services
            </h2>
            <div className="space-y-2.5 text-sm text-[#E8DCC8]/90 leading-relaxed mb-5">
              {PROFILE_INFO.storyParagraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-2">
              {SERVICE_SLIDES.map((srv) => (
                <div
                  key={srv.id}
                  className="rounded-xl bg-white/6 border border-white/10 p-3"
                >
                  <p className="text-xs font-semibold text-[#F2C230]">{srv.title}</p>
                  <p className="text-[11px] text-[#E8DCC8]/80 mt-0.5">{srv.stackNote}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2: Journey (Milestone Chortens) */}
        <section
          id="section-journey"
          className="min-h-[110vh] flex items-center justify-end px-6 py-20 max-w-7xl mx-auto"
        >
          <div className={`pointer-events-auto max-w-md w-full rounded-2xl backdrop-blur-md border p-6 shadow-2xl ${cardBase(night)}`}>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#E0A93B] font-semibold mb-1">
              Stop 02 · Milestone Chortens
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-4">
              Education &amp; Craft
            </h2>
            <div className="space-y-3">
              {JOURNEY_SLIDES.map((j) => {
                const active = selectedJourneyId === j.id;
                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => onSelectJourney(j.id)}
                    className={`w-full text-left rounded-xl p-3.5 border transition cursor-pointer ${
                      active
                        ? 'bg-[#E0A93B]/20 border-[#E0A93B]/70'
                        : 'bg-white/6 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#F4EFE6]">{j.title}</p>
                    <p className="text-[11px] text-[#E0A93B] mt-0.5">{j.subtitle}</p>
                    <p className="text-xs text-[#E8DCC8]/85 mt-1.5 leading-relaxed">{j.quote}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3: Projects (Ghatta Workshop) */}
        <section
          id="section-projects"
          className="min-h-[115vh] flex items-center px-6 py-20 max-w-7xl mx-auto"
        >
          <div className={`pointer-events-auto max-w-md w-full rounded-2xl backdrop-blur-md border p-6 shadow-2xl ${cardBase(night)}`}>
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#E0A93B] font-semibold mb-1">
                  Stop 03 · Ghatta Workshop
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                  Selected Projects
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenAllProjects}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E0A93B] text-[#141B2D] text-xs font-semibold hover:bg-[#F2C230] transition cursor-pointer shrink-0"
              >
                <FolderKanban className="w-3.5 h-3.5" /> All ({PROJECTS.length})
              </button>
            </div>
            <p className="text-xs text-[#E8DCC8]/80 mb-3">
              Click any miniature workbench on the mill terrace or select a project below.
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {PROJECTS.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onSelectProject(proj)}
                  className="text-left rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 hover:border-[#E0A93B]/60 px-3 py-2 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F4EFE6]">{proj.title}</span>
                    <span className="text-[10px] uppercase tracking-wider text-[#E0A93B]">
                      {proj.categoryLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#E8DCC8]/75 mt-0.5 leading-snug">{proj.tagline}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 4: Skills (Stupa Courtyard & Prayer Wheels) */}
        <section
          id="section-skills"
          className="min-h-[115vh] flex items-center justify-end px-6 py-20 max-w-7xl mx-auto"
        >
          <div className={`pointer-events-auto max-w-md w-full rounded-2xl backdrop-blur-md border p-6 shadow-2xl ${cardBase(night)}`}>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#E0A93B] font-semibold mb-1">
              Stop 04 · Stupa Courtyard
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-2">
              Skills &amp; Stack
            </h2>
            <p className="text-xs text-[#E8DCC8]/80 mb-4">
              Hover or click any brass prayer wheel around the stupa to spin it.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SKILL_GROUPS.map((group) => {
                const active = selectedSkillId === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => onSelectSkill(group.id)}
                    className={`text-left rounded-xl p-3 border transition cursor-pointer ${
                      active
                        ? 'bg-[#E0A93B]/20 border-[#E0A93B]'
                        : 'bg-white/6 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#F2C230] mb-1">{group.title}</p>
                    <p className="text-[11px] text-[#E8DCC8]/85 leading-snug">
                      {group.items.join(', ')}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5: Contact & CV (Hulak Ghar Post Office) */}
        <section
          id="section-contact"
          className="min-h-[115vh] flex items-center px-6 py-20 max-w-7xl mx-auto"
        >
          <div className={`pointer-events-auto max-w-md w-full rounded-2xl backdrop-blur-md border p-6 shadow-2xl ${cardBase(night)}`}>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#E0A93B] font-semibold mb-1">
              Stop 05 · Hulak Ghar Post Office
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-3">
              Send a Dispatch
            </h2>

            <div className="flex flex-wrap gap-2 text-xs mb-4">
              <a
                href={`mailto:${PROFILE_INFO.email}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10"
              >
                <Mail className="w-3.5 h-3.5 text-[#E0A93B]" /> Email
              </a>
              <a
                href={PROFILE_INFO.phoneHref}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10"
              >
                <Phone className="w-3.5 h-3.5 text-[#E0A93B]" /> Call
              </a>
              <a
                href={PROFILE_INFO.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10"
              >
                <GitBranch className="w-3.5 h-3.5 text-[#E0A93B]" /> GitHub
              </a>
              <a
                href={PROFILE_INFO.linkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10"
              >
                <Globe className="w-3.5 h-3.5 text-[#E0A93B]" /> LinkedIn
              </a>
              <a
                href={PROFILE_INFO.cvPath}
                download="Mithlesh_Kumar_Das_CV.pdf"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#E0A93B] text-[#141B2D] font-semibold hover:bg-[#F2C230]"
              >
                <Download className="w-3.5 h-3.5" /> CV PDF
              </a>
            </div>

            <form onSubmit={handleContactSubmit} className="space-y-2.5" noValidate>
              <div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#E0A93B]"
                />
                {formErrors.name && <p className="text-[11px] text-[#FCA5A5] mt-1">{formErrors.name}</p>}
              </div>
              <div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#E0A93B]"
                />
                {formErrors.email && <p className="text-[11px] text-[#FCA5A5] mt-1">{formErrors.email}</p>}
              </div>
              <div>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell me about your project or role..."
                  className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#E0A93B]"
                />
                {formErrors.message && <p className="text-[11px] text-[#FCA5A5] mt-1">{formErrors.message}</p>}
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#C8372D] hover:bg-[#D8434E] text-white font-semibold text-xs transition cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Open Mail Draft
              </button>
              {sentNote && (
                <p className="text-[11px] text-[#A8C686]">
                  Your email client should open with this draft ready to send.
                </p>
              )}
            </form>

            <div className="mt-4 pt-3 border-t border-white/10">
              <p className="text-[10px] uppercase tracking-wider text-[#E8DCC8]/60 mb-2 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#E0A93B]" /> Live Shipped Sites
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SHIPPED_LIVE_SITES.map((site) => (
                  <a
                    key={site.name}
                    href={site.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/8 hover:bg-white/15 text-[11px] border border-white/10"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: site.accentColor }}
                    />
                    {site.name}
                    <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6: Summit CTA */}
        <section
          id="section-summit"
          className="min-h-screen flex items-end justify-center px-6 pb-16 max-w-7xl mx-auto"
        >
          <div className={`pointer-events-auto max-w-lg w-full text-center rounded-2xl backdrop-blur-md border p-8 shadow-2xl ${cardBase(night)}`}>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#E0A93B] font-semibold mb-2">
              Stop 06 · Summit
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold mb-3">
              Let’s Build Something Lasting
            </h2>
            <p className="text-sm text-[#E8DCC8]/85 mb-6">
              Open to full-stack, backend, ERP, and AI/RAG engineering collaborations from{' '}
              {PROFILE_INFO.location}.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <a
                href={`mailto:${PROFILE_INFO.email}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E0A93B] text-[#141B2D] font-semibold text-sm hover:bg-[#F2C230] transition"
              >
                <Mail className="w-4 h-4" /> Start a Conversation
              </a>
              <button
                type="button"
                onClick={() => jumpById('hero')}
                className="px-5 py-2.5 rounded-full border border-[#E8DCC8]/30 text-[#F4EFE6] text-sm hover:bg-white/10 transition cursor-pointer"
              >
                Back to Base
              </button>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
