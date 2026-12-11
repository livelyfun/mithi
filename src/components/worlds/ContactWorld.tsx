import { useState, type FormEvent } from 'react';
import {
  Briefcase,
  CheckCircle2,
  FileText,
  GitBranch,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { PROFILE_INFO } from '../../data/portfolioData';
import {
  validateContactForm,
  type ContactFormErrors,
  type ContactFormValues,
} from '../../lib/gameWorld';
import {
  CloudIllustration,
  CvSignpost,
  DistantHorizonHills,
  FirefliesLayer,
  FloatingGreenLedge,
  MoonIllustration,
  SwayingGrassTufts,
  TreeIllustration,
} from '../WorldArt';
import { StageGroundNav } from '../StageGroundNav';

interface ContactWorldProps {
  onNavigate: (index: number) => void;
  onSuccessSubmit: () => void;
}

const NIGHT_STARS = [
  { top: '12%', left: '19%', delay: '0s', size: 'w-1.5 h-1.5' },
  { top: '26%', left: '10%', delay: '0.8s', size: 'w-2 h-2' },
  { top: '10%', left: '61%', delay: '1.3s', size: 'w-1.5 h-1.5' },
  { top: '16%', left: '50%', delay: '0.4s', size: 'w-2 h-2' },
  { top: '28%', left: '80%', delay: '1.9s', size: 'w-1.5 h-1.5' },
  { top: '42%', left: '14%', delay: '1.1s', size: 'w-1.5 h-1.5' },
  { top: '38%', left: '88%', delay: '0.5s', size: 'w-2 h-2' },
];

export function ContactWorld({
  onNavigate,
  onSuccessSubmit,
}: ContactWorldProps) {
  const [values, setValues] = useState<ContactFormValues>({
    name: '',
    email: '',
    message: '',
  });
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitted, setSubmitted] = useState<ContactFormValues | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateContactForm(values);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSubmitted({
      name: values.name.trim(),
      email: values.email.trim(),
      message: values.message.trim(),
    });
    setValues({ name: '', email: '', message: '' });
    onSuccessSubmit();
  };

  return (
    <section
      id="contact"
      aria-label="Contact Me"
      className="relative w-full lg:w-screen shrink-0 min-h-screen lg:h-screen bg-stage-night flex items-center justify-center overflow-hidden px-4 sm:px-8 pt-20 pb-36"
    >
      {/* Living Night Atmosphere: Horizon Hills, Passing Night Clouds, Stars, Meteors & Fireflies */}
      <DistantHorizonHills farColor="#1E1B4B" nearColor="#312E81" opacity={0.5} />
      {NIGHT_STARS.map((star, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`absolute rounded-full bg-white/90 animate-twinkle pointer-events-none ${star.size}`}
          style={{ top: star.top, left: star.left, animationDelay: star.delay }}
        />
      ))}
      <CloudIllustration
        mode="cross"
        tint="night"
        duration="26s"
        delay="-7s"
        className="absolute top-16 left-0 w-32 opacity-45"
      />
      <CloudIllustration
        mode="cross"
        tint="night"
        duration="38s"
        delay="-24s"
        className="hidden md:block absolute top-28 left-0 w-24 opacity-35"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[15%] right-[16%] w-24 h-0.5 rounded-full bg-gradient-to-l from-white via-amber-200 to-transparent shadow-[0_0_8px_#fff] animate-shooting-star"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[24%] right-[34%] w-20 h-0.5 rounded-full bg-gradient-to-l from-white via-sky-200 to-transparent shadow-[0_0_8px_#fff] animate-shooting-star"
        style={{ animationDelay: '-2.7s' }}
      />
      <FirefliesLayer count={6} />
      <SwayingGrassTufts color="#14532D" highlight="#22C55E" />

      <MoonIllustration className="absolute top-16 right-6 sm:right-12 w-16 h-16 sm:w-20 sm:h-20" />
      <FloatingGreenLedge className="hidden md:block lg:hidden absolute bottom-32 left-12" />
      <TreeIllustration className="hidden sm:block absolute bottom-9 right-28 lg:right-[290px] w-24 lg:w-28 z-10" />
      <CvSignpost
        href={PROFILE_INFO.cvPath}
        className="hidden sm:inline-flex absolute bottom-9 right-4 lg:right-[220px] z-20"
      />

      {/* Contact Cards */}
      <div className="relative z-20 max-w-4xl w-full mx-auto -mt-8 lg:-mt-14">
        <h2 className="font-pixel text-2xl sm:text-3xl lg:text-4xl text-white text-center mb-6 sm:mb-7 drop-shadow-[0_3px_0_rgba(0,0,0,0.35)]">
          Contact Me
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Left Card: Get In Touch */}
          <div className="bg-[#433F9E]/85 border-2 border-white/25 arcade-panel rounded-xl p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <h3 className="font-pixel text-base sm:text-lg text-[#FFE01B] mb-4">
                Get In Touch
              </h3>
              <p className="text-sm text-indigo-100 leading-relaxed">
                Open to full-stack, backend, and AI engineering roles, internships, and freelance work. Reach out anytime — I read every message.
              </p>

              <ul className="mt-6 space-y-4">
                <li className="flex items-center gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-[#FACC15] text-slate-950 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <a
                    href={`mailto:${PROFILE_INFO.email}`}
                    className="text-sm text-white hover:text-[#FFE01B] transition-colors break-all"
                  >
                    {PROFILE_INFO.email}
                  </a>
                </li>

                <li className="flex items-center gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-[#FACC15] text-slate-950 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div>
                    <a
                      href={PROFILE_INFO.phoneHref}
                      className="text-sm text-white hover:text-[#FFE01B] transition-colors block"
                    >
                      {PROFILE_INFO.phone}
                    </a>
                    <span className="text-xs text-indigo-200">
                      {PROFILE_INFO.workingHours}
                    </span>
                  </div>
                </li>

                <li className="flex items-center gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-[#FACC15] text-slate-950 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <span className="text-sm text-white">
                    {PROFILE_INFO.location}
                  </span>
                </li>
              </ul>
            </div>

            {/* Social Links */}
            <div className="mt-6 pt-4 border-t border-white/15 flex items-center gap-3">
              <a
                href={PROFILE_INFO.linkedin}
                target="_blank"
                rel="noreferrer"
                aria-label="Mithlesh Kumar Das on LinkedIn"
                title="LinkedIn"
                className="w-10 h-10 rounded-full bg-[#0A66C2] hover:scale-105 text-white flex items-center justify-center transition-transform focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
              >
                <Briefcase className="w-4 h-4" />
              </a>

              <a
                href={PROFILE_INFO.github}
                target="_blank"
                rel="noreferrer"
                aria-label="Mithlesh Kumar Das on GitHub"
                title="GitHub"
                className="w-10 h-10 rounded-full bg-slate-950 hover:scale-105 text-white flex items-center justify-center transition-transform focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
              >
                <GitBranch className="w-4 h-4" />
              </a>

              <a
                href={`mailto:${PROFILE_INFO.email}`}
                aria-label="Email Mithlesh Kumar Das"
                className="w-10 h-10 rounded-full bg-[#DC2626] hover:scale-105 text-white flex items-center justify-center transition-transform focus-visible:outline-2 focus-visible:outline-[#FFE01B]"
              >
                <Mail className="w-4 h-4" />
              </a>

              <a
                href={PROFILE_INFO.cvPath}
                target="_blank"
                rel="noreferrer"
                aria-label="Download Mithlesh Kumar Das CV PDF"
                className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-[#FFE01B]" />
                <span>Download CV</span>
              </a>
            </div>
          </div>

          {/* Right Card: Send Message Form */}
          <div className="bg-[#433F9E]/85 border-2 border-white/25 arcade-panel rounded-xl p-6 sm:p-7 flex flex-col">
            <h3 className="font-pixel text-base sm:text-lg text-[#FFE01B] mb-4">
              Send Message
            </h3>

            {submitted ? (
              <div
                role="status"
                aria-live="polite"
                className="flex-1 flex flex-col items-start justify-center space-y-4"
              >
                <div className="inline-flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Message ready to deliver!</span>
                </div>
                <p className="text-sm text-indigo-100 leading-relaxed">
                  Thanks, <strong className="text-white">{submitted.name}</strong>. Your message has been recorded for{' '}
                  <span className="text-[#FFE01B]">{submitted.email}</span>.
                </p>
                <div className="w-full rounded-lg bg-indigo-950/60 border border-white/15 p-3.5 text-xs text-indigo-100 leading-relaxed">
                  “{submitted.message}”
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={`mailto:${PROFILE_INFO.email}?subject=${encodeURIComponent(
                      `Portfolio inquiry from ${submitted.name}`
                    )}&body=${encodeURIComponent(
                      `${submitted.message}\n\nReply to: ${submitted.email}`
                    )}`}
                    className="font-pixel text-[11px] bg-[#FACC15] hover:bg-[#EAB308] text-slate-950 px-5 py-3 rounded-full transition-colors whitespace-nowrap"
                  >
                    Open Email App
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmitted(null)}
                    className="text-xs font-semibold text-indigo-100 hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    Send another message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-3.5 flex-1 flex flex-col">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-indigo-100 mb-1">
                    Name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={values.name}
                    onChange={(e) => {
                      setValues((prev) => ({ ...prev, name: e.target.value }));
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder="Your name"
                    aria-invalid={Boolean(errors.name)}
                    className="w-full rounded-md bg-white/15 border border-white/35 px-3.5 py-2.5 text-sm text-white placeholder:text-indigo-200/60 focus:outline-none focus:border-[#FFE01B]"
                  />
                  {errors.name && (
                    <p role="alert" className="text-xs text-amber-300 mt-1">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-indigo-100 mb-1">
                    Email
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={(e) => {
                      setValues((prev) => ({ ...prev, email: e.target.value }));
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    className="w-full rounded-md bg-white/15 border border-white/35 px-3.5 py-2.5 text-sm text-white placeholder:text-indigo-200/60 focus:outline-none focus:border-[#FFE01B]"
                  />
                  {errors.email && (
                    <p role="alert" className="text-xs text-amber-300 mt-1">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="flex-1 flex flex-col">
                  <label htmlFor="contact-message" className="block text-xs font-medium text-indigo-100 mb-1">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={3}
                    value={values.message}
                    onChange={(e) => {
                      setValues((prev) => ({ ...prev, message: e.target.value }));
                      if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                    }}
                    placeholder="Tell me about your project or role..."
                    aria-invalid={Boolean(errors.message)}
                    className="w-full flex-1 rounded-md bg-white/15 border border-white/35 px-3.5 py-2.5 text-sm text-white placeholder:text-indigo-200/60 focus:outline-none focus:border-[#FFE01B] resize-none"
                  />
                  {errors.message && (
                    <p role="alert" className="text-xs text-amber-300 mt-1">
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    className="font-pixel text-xs text-slate-950 bg-[#FACC15] hover:bg-[#EAB308] px-6 py-3 rounded-full shadow-[0_4px_0_#A16207] active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
                  >
                    Send Message
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <StageGroundNav stageIndex={5} ground="grass" onNavigate={onNavigate} />
    </section>
  );
}
