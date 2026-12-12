import React from 'react';
import { GraduationCap, Calendar, MapPin, Award } from 'lucide-react';
import { EducationItem } from '../../types';
import { Card } from '../ui';

interface EducationSectionProps {
  education: EducationItem[];
}

export const EducationSection: React.FC<EducationSectionProps> = ({ education }) => {
  if (education.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/15 p-8 text-center font-mono text-sm opacity-70">
        credentials.txt is empty — add education &amp; credentials in the Admin CMS.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p className="font-mono text-xs terminal-accent-text">// ACADEMIC_&_CERTIFICATIONS</p>
          <h2 className="mt-0.5 text-xl font-bold">Education &amp; Credentials</h2>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-xs opacity-75">
          {education.length} {education.length === 1 ? 'record' : 'records'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {education.map((edu) => (
          <Card key={edu._id} variant="terminal" padding="md" hoverable>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] terminal-accent-text">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold leading-snug">{edu.degree}</h3>
                <p className="mt-0.5 text-sm font-medium terminal-accent-text">
                  {edu.institution}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3 font-mono text-xs opacity-75">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 terminal-accent-text" />
                {edu.startDate} — {edu.endDate}
              </span>
              {edu.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 opacity-70" />
                  {edu.location}
                </span>
              )}
            </div>

            {edu.description && (
              <div
                className="rich-content mt-3 text-xs leading-relaxed opacity-85 sm:text-sm"
                dangerouslySetInnerHTML={{ __html: edu.description }}
              />
            )}

            {edu.highlights && edu.highlights.length > 0 && (
              <ul className="mt-3 space-y-1.5 border-t border-white/10 pt-3">
                {edu.highlights.map((hl, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs opacity-85">
                    <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 terminal-accent-text" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
};
