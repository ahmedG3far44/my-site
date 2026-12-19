import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getServerProjectBySlug } from '@/lib/portfolioServer';
import {
  buildProjectDetailJsonLd,
  buildProjectMetadata,
  resolveSiteUrl,
} from '@/lib/seo';
import { ProjectDetailClient } from '@/components/projects/ProjectDetailClient';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { project, bundle } = await getServerProjectBySlug(slug);

  if (!project) {
    return {
      title: 'Project Not Found',
      description: 'The requested project case study could not be found.',
      robots: { index: false, follow: false },
    };
  }

  return buildProjectMetadata(project, bundle);
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const { project, bundle } = await getServerProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const siteUrl = resolveSiteUrl(bundle.config.seo.canonicalUrl);
  const canonicalUrl = `${siteUrl}/projects/${project.slug}`;
  const jsonLd = buildProjectDetailJsonLd(project, bundle, siteUrl);

  const otherProjects = bundle.projects.filter((p) => p._id !== project._id);
  const activeWallpaper =
    bundle.config.wallpapers.find((w) => w.id === bundle.config.activeWallpaperId) ||
    bundle.config.wallpapers[0];
  const wallpaperUrl = activeWallpaper?.url || '';
  const wallpaperMediaType: 'image' | 'video' =
    activeWallpaper?.mediaType === 'video' ||
    /\.(mp4|webm)(\?.*)?$/i.test(wallpaperUrl) ||
    wallpaperUrl.includes('/video/upload/')
      ? 'video'
      : 'image';

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProjectDetailClient
        project={project}
        otherProjects={otherProjects}
        about={bundle.about}
        config={bundle.config}
        canonicalUrl={canonicalUrl}
        wallpaperUrl={wallpaperUrl}
        wallpaperMediaType={wallpaperMediaType}
      />
    </>
  );
}
