'use client';

import React from 'react';
import { SkillGroupItem } from '../../types';
import { Card, DynamicIcon } from '../ui';

interface SkillsSectionProps {
  skills: SkillGroupItem[];
}

export const SkillsSection: React.FC<SkillsSectionProps> = ({ skills }) => {
  if (skills.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/15 p-8 text-center font-mono text-sm opacity-70">
        skills.json is empty — add skill groups in the Admin CMS.
      </div>
    );
  }

  const totalSkills = skills.reduce((sum, group) => sum + group.skills.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <h2 className="text-xl font-bold">Skills &amp; Capabilities</h2>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-xs opacity-75">
          {totalSkills} {totalSkills === 1 ? 'skill' : 'skills'}
        </span>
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
                  className="terminal-accent-soft inline-flex h-fit items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-medium transition"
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
