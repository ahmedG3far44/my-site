import { NextResponse } from 'next/server';
import { getServerPortfolioBundle } from '@/lib/portfolioServer';
import { deduplicateKeywords, resolveSiteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

/**
 * GET /llms.txt — Standard LLM discovery index (llmstxt.org)
 * Helps ChatGPT, Gemini, Perplexity, Claude, and Bing Copilot discover and accurately cite
 * the portfolio owner, expertise, and every standalone project case study page.
 */
export async function GET() {
  const bundle = await getServerPortfolioBundle();
  const siteUrl = resolveSiteUrl(bundle.config.seo.canonicalUrl);
  const { about, config, contact, projects, skills, experiences } = bundle;

  const authorName = about.fullName || config.seo.author || 'Portfolio Owner';
  const summary =
    config.seo.metaDescription?.trim() ||
    `${about.jobTitle}. ${about.focusOn} Core stack: ${about.stack}.`;

  const allSkills = deduplicateKeywords(
    [
      ...skills.flatMap((g) => g.skills.map((s) => s.name)),
      ...(about.tools || []),
      ...(about.customTools || []).filter((t) => t.visible !== false).map((t) => t.name),
    ],
    40
  );

  const lines: string[] = [
    `# ${authorName} — ${about.jobTitle}`,
    '',
    `> ${summary}`,
    '',
    `- Website: ${siteUrl}`,
    `- Location: ${about.location}${about.availableForRemote ? ` (${about.remoteStatusText})` : ''}`,
    `- Experience: ${about.experienceYears}`,
    ...(about.stack ? [`- Core Stack: ${about.stack}`] : []),
    ...(contact.email ? [`- Email: ${contact.email}`] : []),
    ...(about.githubUrl ? [`- GitHub: ${about.githubUrl}`] : []),
    ...(about.linkedinUrl ? [`- LinkedIn: ${about.linkedinUrl}`] : []),
    '',
    '## Main Pages',
    `- [Interactive Portfolio OS Home](${siteUrl}): Full developer profile, experience, skills, education, testimonials, and project estimator.`,
    `- [Projects & Case Studies Index](${siteUrl}/projects): Complete index of ${projects.length} software engineering projects and case studies.`,
    `- [Full LLM Knowledge Dossier](${siteUrl}/llms-full.txt): Complete plain-text Markdown dossier containing full project case studies, work experience, skills, education, and testimonials.`,
    `- [XML Sitemap](${siteUrl}/sitemap.xml): Machine-readable sitemap of all indexed pages.`,
    '',
    '## Published Projects & Case Studies',
  ];

  if (projects.length === 0) {
    lines.push('- No projects published yet.');
  } else {
    for (const project of projects) {
      const tags = project.techTags.length > 0 ? ` | Tech: ${project.techTags.join(', ')}` : '';
      const links = [
        project.liveUrl ? `Live: ${project.liveUrl}` : '',
        project.repoUrl ? `Repo: ${project.repoUrl}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      lines.push(
        `- [${project.title}](${siteUrl}/projects/${project.slug}): ${project.summary}${tags}${
          links ? ` (${links})` : ''
        }`
      );
    }
  }

  if (allSkills.length > 0) {
    lines.push('', '## Core Technologies & Skills', allSkills.join(', '));
  }

  if (experiences.length > 0) {
    lines.push('', '## Experience Highlights');
    for (const exp of experiences.slice(0, 6)) {
      const period = exp.current
        ? `${exp.startDate} – Present`
        : `${exp.startDate}${exp.endDate ? ` – ${exp.endDate}` : ''}`;
      lines.push(`- **${exp.role}** at ${exp.company} (${period}) — ${exp.location}`);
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
