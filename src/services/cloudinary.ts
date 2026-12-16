import { api, getAccessToken } from './api';
import { validateMediaFile } from '../utils/mediaValidation';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '/api').replace(/\/+$/, '');
const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '';
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '';

export interface UploadResult {
  url: string;
  publicId: string;
  resourceType: 'image' | 'video' | string;
  provider: 'cloudinary' | 'local';
}

interface SignatureResponse {
  success: boolean;
  configured: boolean;
  data?: {
    timestamp: number;
    signature: string;
    folder: string;
    cloudName: string;
    apiKey: string;
  };
}

function uploadWithXhr(
  url: string,
  formData: FormData,
  options: {
    withCredentials?: boolean;
    headers?: Record<string, string>;
    onProgress?: (percent: number) => void;
  }
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.withCredentials = Boolean(options.withCredentials);

    if (options.headers) {
      for (const [key, value] of Object.entries(options.headers)) {
        xhr.setRequestHeader(key, value);
      }
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options.onProgress) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        options.onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          options.onProgress?.(100);
          resolve(parsed);
        } else {
          reject(new Error(parsed?.error?.message || parsed?.message || 'Upload failed'));
        }
      } catch {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading media.'));
    xhr.send(formData);
  });
}

/**
 * Uploads an image, thumbnail, or video:
 * 1. If VITE_CLOUDINARY_CLOUD_NAME + VITE_CLOUDINARY_UPLOAD_PRESET are set -> direct unsigned Cloudinary upload.
 * 2. Else tries signed Cloudinary parameters from /api/uploads/signature.
 * 3. Else uploads directly through /api/uploads/media (which uses server Cloudinary or local /uploads fallback).
 */
export async function uploadMediaFile(
  file: File,
  folder = 'terminal-portfolio',
  onProgress?: (percent: number) => void,
  scope: 'image' | 'video' | 'both' = 'both'
): Promise<UploadResult> {
  const validationError = validateMediaFile(file, scope);
  if (validationError) {
    throw new Error(validationError);
  }

  const isVideo = file.type.startsWith('video/') || /\.(mp4|webm)$/i.test(file.name);
  const resourceType = isVideo ? 'video' : 'image';

  // Strategy 1: Direct unsigned Cloudinary upload from Vite env vars
  if (CLOUD_NAME && UPLOAD_PRESET) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('upload_preset', UPLOAD_PRESET);
    fd.append('folder', folder);

    const data = (await uploadWithXhr(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`,
      fd,
      { onProgress }
    )) as { secure_url: string; public_id: string; resource_type: string };

    return {
      url: data.secure_url,
      publicId: data.public_id,
      resourceType: data.resource_type,
      provider: 'cloudinary',
    };
  }

  // Strategy 2: Check backend Cloudinary signature
  try {
    const sigRes = await api.post<SignatureResponse>('/uploads/signature', { folder });
    if (sigRes.configured && sigRes.data) {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', sigRes.data.apiKey);
      fd.append('timestamp', String(sigRes.data.timestamp));
      fd.append('signature', sigRes.data.signature);
      fd.append('folder', sigRes.data.folder);

      const data = (await uploadWithXhr(
        `https://api.cloudinary.com/v1_1/${sigRes.data.cloudName}/${resourceType}/upload`,
        fd,
        { onProgress }
      )) as { secure_url: string; public_id: string; resource_type: string };

      return {
        url: data.secure_url,
        publicId: data.public_id,
        resourceType: data.resource_type,
        provider: 'cloudinary',
      };
    }
  } catch {
    // Fall through to backend media upload
  }

  // Strategy 3: Backend multer upload endpoint (Cloudinary or local disk fallback)
  const fd = new FormData();
  fd.append('file', file);
  fd.append('folder', folder);

  const token = getAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
    headers['x-access-token'] = token;
  }

  const res = (await uploadWithXhr(`${API_BASE}/uploads/media`, fd, {
    withCredentials: true,
    headers,
    onProgress,
  })) as {
    data: {
      url: string;
      publicId: string;
      resourceType: string;
      provider: 'cloudinary' | 'local';
    };
  };

  return res.data;
}

export interface ResumeUploadResult {
  url: string;
  fileName: string;
  bytes: number;
}

const RESUME_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadResumePdf(
  file: File,
  onProgress?: (percent: number) => void
): Promise<ResumeUploadResult> {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    throw new Error('Unsupported resume format. Please upload a PDF (.pdf) file.');
  }
  if (file.size > RESUME_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(`Resume PDF is too large (${mb} MB). Maximum allowed size is 5 MB.`);
  }

  const fd = new FormData();
  fd.append('file', file);

  const token = getAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
    headers['x-access-token'] = token;
  }

  const res = (await uploadWithXhr(`${API_BASE}/uploads/resume`, fd, {
    withCredentials: true,
    headers,
    onProgress,
  })) as { data: ResumeUploadResult };

  return res.data;
}

export async function uploadPublicTestimonialAvatar(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ url: string; publicId: string; provider: string }> {
  const validationError = validateMediaFile(file, 'image');
  if (validationError) {
    throw new Error(validationError);
  }

  const fd = new FormData();
  fd.append('file', file);

  const res = (await uploadWithXhr(`${API_BASE}/testimonials/public/upload-avatar`, fd, {
    withCredentials: false,
    onProgress,
  })) as { data: { url: string; publicId: string; provider: string } };

  return res.data;
}

const QUOTATION_REF_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const QUOTATION_BRIEF_DOC_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export interface QuotationImageUploadResult {
  url: string;
  fileName: string;
  bytes: number;
  provider: string;
}

export interface QuotationBriefDocUploadResult {
  url: string;
  fileName: string;
  mimeType: string;
  bytes: number;
}

export async function uploadPublicQuotationImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<QuotationImageUploadResult> {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  const lower = file.name.toLowerCase();
  const validExt = /\.(png|jpe?g|webp|gif)$/i.test(lower);
  if (!allowedTypes.includes(file.type) && !validExt) {
    throw new Error('Unsupported image format. Please upload PNG, JPG, WebP, or GIF.');
  }
  if (file.size > QUOTATION_REF_IMAGE_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(`Image is too large (${mb} MB). Maximum size is 5 MB.`);
  }

  const fd = new FormData();
  fd.append('file', file);

  const res = (await uploadWithXhr(`${API_BASE}/quotations/public/upload-reference-image`, fd, {
    withCredentials: false,
    onProgress,
  })) as { data: QuotationImageUploadResult };

  return res.data;
}

export async function uploadPublicBriefDocument(
  file: File,
  onProgress?: (percent: number) => void
): Promise<QuotationBriefDocUploadResult> {
  const lower = file.name.toLowerCase();
  const allowedMimes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];
  const validExt = /\.(pdf|doc|docx)$/i.test(lower);
  if (!allowedMimes.includes(file.type) && !validExt) {
    throw new Error('Unsupported document format. Please upload a PDF (.pdf) or Word (.doc, .docx) file.');
  }
  if (file.size > QUOTATION_BRIEF_DOC_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(`Brief document is too large (${mb} MB). Maximum allowed size is 10 MB.`);
  }

  const fd = new FormData();
  fd.append('file', file);

  const res = (await uploadWithXhr(`${API_BASE}/quotations/public/upload-brief-doc`, fd, {
    withCredentials: false,
    onProgress,
  })) as { data: QuotationBriefDocUploadResult };

  return res.data;
}
