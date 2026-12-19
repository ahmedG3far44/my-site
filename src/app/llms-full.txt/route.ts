import { NextResponse } from 'next/server';
import { getServerPortfolioBundle } from '@/lib/portfolioServer';
import { deduplicateKeywords, htmlToCleanMarkdown, resolveSiteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

/**
 * GET /llms-full.txt — Complete Markdown knowledge base for AI / LLM search engines
 * (ChatGPT Search, Google Gemini, Perplexity, Claude, Bing Copilot).
 */
export async function GET() {
  const bundle = await getServerPortfolioBundle();
  const siteUrl = resolveSiteUrl(bundle.config.seo.canonicalUrl);
  const { about, config, contact, experiences, projects, skills, education, testimonials } = bundle;

  const authorName = about.fullName || config.seo.author || 'Portfolio Owner';
  const lines: string[] = [
    `# ${authorName} — ${about.jobTitle}`,
    '',
    `> ${config.seo.metaDescription || about.focusOn}`,
    '',
    '## Profile & Contact',
    `- Canonical URL: ${siteUrl}`,
    `- Full Name: ${authorName}`,
    `- Role / Title: ${about.jobTitle}`,
    ...(about.focusOn ? [`- Engineering Focus: ${about.focusOn}`] : []),
    ...(about.stack ? [`- Core Tech Stack: ${about.stack}`] : []),
    `- Experience: ${about.experienceYears}`,
    `- Location: ${about.location}`,
    `- Availability: ${about.availableForRemote ? about.remoteStatusText : contact.availabilityText}`,
    ...(contact.email ? [`- Email: ${contact.email}`] : []),
    ...(about.githubUrl ? [`- GitHub: ${about.githubUrl}`] : []),
    ...(about.linkedinUrl ? [`- LinkedIn: ${about.linkedinUrl}`] : []),
  ];

  for (const social of contact.socials || []) {
    if (social.url) {
      lines.push(`- ${social.label || social.platform}: ${social.url}`);
    }
  }

  if (config.seo.keywords.length > 0) {
    lines.push(`- Primary Keywords: ${config.seo.keywords.join(', ')}`);
  }

  // Skills
  if (skills.length > 0) {
    lines.push('', '## Technical Skills');
    for (const group of skills) {
      const skillList = group.skills.map((s) => `${s.name} (${s.level})`).join(', ');
      lines.push(`- **${group.category}**: ${skillList}`);
    }
  }

  // Experience
  if (experiences.length > 0) {
    lines.push('', '## Work Experience');
    for (const exp of experiences) {
      const period = exp.current
        ? `${exp.startDate} – Present`
        : `${exp.startDate}${exp.endDate ? ` – ${exp.endDate}` : ''}`;
      lines.push('', `### ${exp.role} — ${exp.company}`);
      lines.push(`- Period: ${period} | Location: ${exp.location}`);
      if (exp.techStack.length > 0) {
        lines.push(`- Technologies: ${exp.techStack.join(', ')}`);
      }
      if (exp.description) {
        lines.push('', htmlToCleanMarkdown(exp.description));
      }
      if (exp.highlights.length > 0) {
        lines.push('');
        for (const h of exp.highlights) {
          lines.push(`- ${h}`);
        }
      }
    }
  }

  // Education
  if (education.length > 0) {
    lines.push('', '## Education');
    for (const edu of education) {
      lines.push(
        `- **${edu.degree}** — ${edu.institution} (${edu.startDate} – ${edu.endDate})${
          edu.location ? `, ${edu.location}` : ''
        }`
      );
      if (edu.description) {
        lines.push(`  ${htmlToCleanMarkdown(edu.description)}`);
      }
    }
  }

  // Full Project Case Studies
  if (projects.length > 0) {
    lines.push('', `## Projects & Technical Case Studies (${projects.length})`);
    for (const project of projects) {
      const projectUrl = `${siteUrl}/projects/${project.slug}`;
      const keywords = deduplicateKeywords(
        [...(project.seoKeywords || []), ...(project.techTags || [])],
        20
      );
      lines.push('', `### ${project.title}`);
      lines.push(`- Page URL: ${projectUrl}`);
      lines.push(`- Slug: ${project.slug}`);
      if (project.year) lines.push(`- Year: ${project.year}`);
      if (project.liveUrl) lines.push(`- Live Demo: ${project.liveUrl}`);
      if (project.repoUrl) lines.push(`- Source Repository: ${project.repoUrl}`);
      if (project.techTags.length > 0) {
        lines.push(`- Tech Stack: ${project.techTags.join(', ')}`);
      }
      if (keywords.length > 0) {
        lines.push(`- Keywords: ${keywords.join(', ')}`);
      }
      lines.push(`- Summary: ${project.seoDescription?.trim() || project.summary}`);

      const cleanBody = htmlToCleanMarkdown(project.content);
      if (cleanBody) {
        lines.push('', cleanBody);
      }
    }
  }

  // Testimonials
  if (testimonials.length > 0) {
    lines.push('', '## Client Testimonials & Recommendations');
    for (const item of testimonials) {
      lines.push(
        `- "${item.quote}" — **${item.name}**, ${item.role}${item.company ? ` at ${item.company}` : ''}`
      );
    }
  }

  lines.push('');

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600',
    },
  });
}
