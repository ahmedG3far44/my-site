'use client';

import React, { useRef, useState } from 'react';
import { UploadCloud, X, Film, Image as ImageIcon, CheckCircle2 } from 'lucide-react';
import { uploadMediaFile } from '../../services/cloudinary';
import {
  ACCEPT_ALL_MEDIA_FILES,
  ACCEPT_IMAGE_FILES,
  ACCEPT_VIDEO_FILES,
  isVideoMediaUrl,
  validateMediaFile,
} from '../../utils/mediaValidation';
import { Button } from './Button';
import { ErrorMessage } from './ErrorMessage';

interface MediaUploaderProps {
  label: string;
  value: string;
  onChange: (url: string, publicId?: string) => void;
  accept?: 'image' | 'video' | 'both';
  folder?: string;
  disabled?: boolean;
  error?: string;
  helperText?: string;
}

export const MediaUploader: React.FC<MediaUploaderProps> = ({
  label,
  value,
  onChange,
  accept = 'image',
  folder = 'terminal-portfolio',
  disabled = false,
  error,
  helperText,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);
  const [providerBadge, setProviderBadge] = useState<string | null>(null);

  const acceptAttr =
    accept === 'video'
      ? ACCEPT_VIDEO_FILES
      : accept === 'both'
        ? ACCEPT_ALL_MEDIA_FILES
        : ACCEPT_IMAGE_FILES;

  const defaultLimitHint =
    accept === 'video'
      ? 'MP4 / WebM ≤ 15 MB'
      : accept === 'both'
        ? 'MP4 / WebM ≤ 15 MB · GIF / PNG ≤ 5 MB · JPEG / WebP ≤ 3 MB'
        : 'GIF / PNG ≤ 5 MB · JPEG / WebP ≤ 3 MB';

  const isVideoUrl = (url: string) => accept === 'video' || isVideoMediaUrl(url);

  const handleFileChange = async (file?: File) => {
    if (!file || disabled || isUploading) return;
    setLocalError(null);

    const validationError = validateMediaFile(file, accept);
    if (validationError) {
      setLocalError(validationError);
      return;
    }

    setIsUploading(true);
    setProgress(5);
    try {
      const result = await uploadMediaFile(file, folder, (pct) => setProgress(pct), accept);
      onChange(result.url, result.publicId);
      setProviderBadge(result.provider === 'cloudinary' ? 'Cloudinary' : 'Local Media');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-slate-300">{label}</label>
        {providerBadge && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            {providerBadge}
          </span>
        )}
      </div>

      {/* Preview */}
      {value && (
        <div className="relative overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950">
          {isVideoUrl(value) ? (
            <video
              src={value}
              autoPlay
              muted
              loop
              playsInline
              controls
              className="max-h-48 w-full object-contain"
            />
          ) : (
            <img src={value} alt={label} className="max-h-48 w-full object-cover" />
          )}
          {!disabled && (
            <button
              type="button"
              onClick={() => {
                onChange('', '');
                setProviderBadge(null);
              }}
              aria-label={`Remove ${label}`}
              className="absolute top-2 right-2 rounded-lg bg-slate-950/80 p-1.5 text-slate-200 backdrop-blur transition hover:bg-rose-500 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Upload Dropzone + Manual URL */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="text"
          value={value}
          readOnly={disabled || isUploading}
          disabled={disabled || isUploading}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            accept === 'video'
              ? 'Paste video URL or upload MP4/WebM...'
              : 'Paste image URL or upload via Cloudinary...'
          }
          className={`min-w-0 flex-1 rounded-lg border bg-slate-950/75 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
            error || localError
              ? 'border-rose-500/70 focus:ring-rose-500/25'
              : 'border-slate-700/80 focus:border-sky-400 focus:ring-sky-500/25'
          } ${disabled || isUploading ? 'cursor-not-allowed opacity-65' : ''}`}
        />

        <input
          ref={inputRef}
          type="file"
          accept={acceptAttr}
          className="hidden"
          onChange={(e) => {
            handleFileChange(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <Button
          variant="secondary"
          size="sm"
          disabled={disabled || isUploading}
          isLoading={isUploading}
          loadingText={`${progress}%`}
          leftIcon={
            accept === 'video' ? (
              <Film className="h-3.5 w-3.5" />
            ) : accept === 'image' ? (
              <ImageIcon className="h-3.5 w-3.5" />
            ) : (
              <UploadCloud className="h-3.5 w-3.5" />
            )
          }
          onClick={() => inputRef.current?.click()}
        >
          Upload {accept === 'video' ? 'Video' : 'File'}
        </Button>
      </div>

      {/* Upload Progress Bar */}
      {isUploading && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-sky-400 transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {localError && (
        <ErrorMessage message={localError} onClose={() => setLocalError(null)} />
      )}
      {error && !localError && <p className="text-xs font-medium text-rose-400">{error}</p>}
      {!error && !localError && (
        <p className="font-mono text-[10px] text-slate-500">{helperText || defaultLimitHint}</p>
      )}
    </div>
  );
};
