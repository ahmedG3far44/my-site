import React from 'react';
import { Quote } from 'lucide-react';
import { TestimonialItem } from '../../types';
import { Card } from '../ui';

interface TestimonialsSectionProps {
  testimonials: TestimonialItem[];
}

export const TestimonialsSection: React.FC<TestimonialsSectionProps> = ({ testimonials }) => {
  if (testimonials.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/15 p-8 text-center font-mono text-sm opacity-70">
        testimonials.md is empty — add client or colleague quotes in the Admin CMS.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p className="font-mono text-xs terminal-accent-text">// PEER_ENDORSEMENTS</p>
          <h2 className="mt-0.5 text-xl font-bold">Testimonials</h2>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-xs opacity-75">
          {testimonials.length} {testimonials.length === 1 ? 'quote' : 'quotes'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((t) => (
          <Card key={t._id} variant="terminal" padding="md" hoverable className="flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <Quote className="h-5 w-5 opacity-45 terminal-accent-text" />
              <span className="terminal-accent-soft rounded-full border px-2.5 py-0.5 font-mono text-[10px] capitalize">
                {t.type === 'feedback' ? 'Feedback' : 'Recommendation'}
              </span>
            </div>

            <blockquote className="mt-3 flex-1 text-sm leading-relaxed opacity-90">
              &ldquo;{t.quote}&rdquo;
            </blockquote>

            <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3.5">
              {t.avatarUrl ? (
                <img
                  src={t.avatarUrl}
                  alt={t.name}
                  className="h-10 w-10 rounded-full border border-white/15 object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 font-mono text-xs font-bold terminal-accent-text">
                  {t.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{t.name}</p>
                <p className="truncate text-xs opacity-70">
                  {t.role} · <span className="terminal-accent-text">{t.company}</span>
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
