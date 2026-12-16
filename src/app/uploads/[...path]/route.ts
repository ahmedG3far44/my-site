import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { getUploadsBaseDir } from '@/lib/uploads';

const MIME_MAP: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

// GET /uploads/[...path] — Serve locally uploaded resumes, briefs, images, and videos safely
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return NextResponse.json({ success: false, message: 'File not found.' }, { status: 404 });
  }

  // Prevent path traversal
  if (segments.some((seg) => seg === '..' || seg.includes('/') || seg.includes('\\'))) {
    return NextResponse.json({ success: false, message: 'Invalid path.' }, { status: 400 });
  }

  const candidateDirs = [
    getUploadsBaseDir(),
    path.join(process.cwd(), 'uploads'),
  ];

  let resolvedFile: string | null = null;
  for (const baseDir of candidateDirs) {
    const fullPath = path.resolve(/*turbopackIgnore: true*/ baseDir, ...segments);
    const normalizedBase = path.resolve(/*turbopackIgnore: true*/ baseDir);
    if (!fullPath.startsWith(normalizedBase + path.sep) && fullPath !== normalizedBase) {
      continue;
    }
    if (
      fs.existsSync(/*turbopackIgnore: true*/ fullPath) &&
      fs.statSync(/*turbopackIgnore: true*/ fullPath).isFile()
    ) {
      resolvedFile = fullPath;
      break;
    }
  }

  if (!resolvedFile) {
    return NextResponse.json({ success: false, message: 'File not found.' }, { status: 404 });
  }

  const ext = path.extname(resolvedFile).toLowerCase();
  const contentType = MIME_MAP[ext] || 'application/octet-stream';
  const fileBuffer = await fs.promises.readFile(/*turbopackIgnore: true*/ resolvedFile);

  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=31536000, immutable',
  };

  if (ext === '.pdf') {
    headers['Content-Disposition'] = 'inline';
  }

  return new NextResponse(fileBuffer, { status: 200, headers });
}
