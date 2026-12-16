import fs from 'fs';
import path from 'path';

export function getUploadsBaseDir(): string {
  // On Vercel serverless, process.cwd() is read-only; fall back to /tmp/uploads if Cloudinary isn't configured
  if (process.env.VERCEL === '1') {
    const tmpDir = path.join('/tmp', 'uploads');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    return tmpDir;
  }

  const localDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(localDir)) {
    fs.mkdirSync(localDir, { recursive: true });
  }
  return localDir;
}

export function ensureUploadSubdir(...segments: string[]): string {
  const dir = path.join(getUploadsBaseDir(), ...segments);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}
