import React from 'react';
import { Briefcase, Calendar, MapPin, CheckCircle2 } from 'lucide-react';
import { ExperienceItem } from '../../types';
import { Card } from '../ui';

interface ExperienceSectionProps {
  experiences: ExperienceItem[];
}

const HIGHLIGHT_METRIC_SPLIT =
  /([+-]?\d+(?:[.,]\d+)?%|\$\d+(?:[.,]\d+)?[KMBkmb+]?|\b\d+(?:[.,]\d+)?(?:ms|x|X|[KMBkmb]\+?)\b)/g;

function renderHighlightedText(text: string): React.ReactNode {
  const parts = text.split(HIGHLIGHT_METRIC_SPLIT);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={idx} data-theme-accent="pill" className="theme-accent-highlight">
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const ExperienceSection: React.FC<ExperienceSectionProps> = ({ experiences }) => {
  if (experiences.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/15 p-8 text-center font-mono text-sm opacity-70">
        experience.log is empty — add roles in the Admin CMS.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p className="font-mono text-xs terminal-accent-text">// CAREER_TIMELINE</p>
          <h2 className="mt-0.5 text-xl font-bold">Work Experience</h2>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-xs opacity-75">
          {experiences.length} {experiences.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="relative space-y-5 pl-4 before:absolute before:top-3 before:bottom-3 before:left-[7px] before:w-px before:bg-white/15">
        {experiences.map((item) => (
          <div key={item._id} className="relative pl-4">
            <span
              className={`absolute top-5 -left-[13px] h-3 w-3 rounded-full border-2 border-slate-950 ${
                item.current ? 'terminal-accent-bg shadow-[0_0_12px_var(--terminal-accent)]' : 'bg-slate-400'
              }`}
            />

            <Card variant="terminal" padding="md" hoverable>
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold sm:text-lg">{item.role}</h3>
                    {item.current && (
                      <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                        CURRENT
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs opacity-80">
                    <span className="inline-flex items-center gap-1.5 font-medium terminal-accent-text">
                      <Briefcase className="h-3.5 w-3.5" />
                      {item.company}
                    </span>
                    {item.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 opacity-70" />
                        {item.location}
                      </span>
                    )}
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs opacity-80">
                  <Calendar className="h-3.5 w-3.5 terminal-accent-text" />
                  {item.startDate} — {item.current ? 'Present' : item.endDate || 'Present'}
                </span>
              </div>

              <div
                className="rich-content mt-3 text-sm opacity-90"
                dangerouslySetInnerHTML={{ __html: item.description }}
              />

              {item.highlights && item.highlights.length > 0 && (
                <ul className="mt-3 space-y-1.5 border-t border-white/10 pt-3">
                  {item.highlights.map((hl, i) => (
                    <li key={i} className="rich-content flex items-start gap-2 text-xs opacity-90">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 terminal-accent-text" />
                      <span>{renderHighlightedText(hl)}</span>
                    </li>
                  ))}
                </ul>
              )}

              {item.techStack && item.techStack.length > 0 && (
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {item.techStack.map((tech, idx) => (
                    <span
                      key={`${tech}-${idx}`}
                      className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] opacity-85"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
};
