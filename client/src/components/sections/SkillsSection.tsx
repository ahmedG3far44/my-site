import React from 'react';
import { SkillGroupItem } from '../../types';
import { Card, DynamicIcon } from '../ui';

interface SkillsSectionProps {
  skills: SkillGroupItem[];
}

const levelStyles: Record<string, string> = {
  Core: 'terminal-accent-soft border font-semibold',
  Advanced: 'border-white/15 bg-white/[0.08]',
  Proficient: 'border-white/10 bg-white/[0.04] opacity-85',
};

export const SkillsSection: React.FC<SkillsSectionProps> = ({ skills }) => {
  if (skills.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/15 p-8 text-center font-mono text-sm opacity-70">
        skills.json is empty — add skill groups in the Admin CMS.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p className="font-mono text-xs terminal-accent-text">// TECHNICAL_STACK</p>
          <h2 className="mt-0.5 text-xl font-bold">Skills &amp; Capabilities</h2>
        </div>
        <div className="hidden items-center gap-3 font-mono text-[11px] sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full terminal-accent-bg" /> Core
          </span>
          <span className="inline-flex items-center gap-1.5 opacity-80">
            <span className="h-2 w-2 rounded-full bg-white/60" /> Advanced
          </span>
          <span className="inline-flex items-center gap-1.5 opacity-60">
            <span className="h-2 w-2 rounded-full bg-white/30" /> Proficient
          </span>
        </div>
      </div>

      <div className="grid grid-flow-row grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {skills.map((group) => (
          <Card key={group._id} variant="terminal" padding="md" hoverable className="flex h-full flex-col">
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] terminal-accent-text">
                <DynamicIcon name={group.icon} className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold">{group.category}</h3>
                <p className="font-mono text-[11px] opacity-60">
                  &quot;{group.category.toLowerCase().replace(/\s+/g, '_')}&quot;: [{group.skills.length}]
                </p>
              </div>
            </div>

            <div className="mt-3.5 flex flex-wrap content-start items-start gap-2">
              {group.skills.map((skill, idx) => (
                <span
                  key={`${skill.name}-${idx}`}
                  className={`inline-flex h-fit items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                    levelStyles[skill.level] || levelStyles.Advanced
                  }`}
                >
                  <span>{skill.name}</span>
                </span>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
