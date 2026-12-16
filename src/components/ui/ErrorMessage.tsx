'use client';

import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

interface ErrorMessageProps {
  message: string | null;
  fieldErrors?: Record<string, string>;
  onClose: () => void;
  autoHideMs?: number;
  className?: string;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  fieldErrors,
  onClose,
  autoHideMs = 5000,
  className = '',
}) => {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => {
      onClose();
    }, autoHideMs);
    return () => window.clearTimeout(timer);
  }, [message, autoHideMs, onClose]);

  if (!message) return null;

  const extraErrors = fieldErrors ? Object.entries(fieldErrors) : [];

  return (
    <div
      role="alert"
      className={`alert-error relative overflow-hidden rounded-xl border border-rose-500/45 bg-rose-950/85 px-4 py-3 text-sm text-rose-100 backdrop-blur-md ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="alert-error-icon mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug">{message}</p>
          {extraErrors.length > 0 && (
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs opacity-90">
              {extraErrors.map(([field, err]) => (
                <li key={field}>
                  <span className="font-mono capitalize">{field}:</span> {err}
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close error message"
          className="alert-error-close inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-rose-200 transition hover:bg-rose-600 hover:text-white"
        >
          <span>Close</span>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="absolute right-0 bottom-0 left-0 h-0.5 bg-rose-500/20">
        <div key={message} className="animate-shrink-5s h-full bg-rose-500" />
      </div>
    </div>
  );
};

interface SuccessMessageProps {
  message: string | null;
  onClose: () => void;
  autoHideMs?: number;
  className?: string;
}

export const SuccessMessage: React.FC<SuccessMessageProps> = ({
  message,
  onClose,
  autoHideMs = 4500,
  className = '',
}) => {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => {
      onClose();
    }, autoHideMs);
    return () => window.clearTimeout(timer);
  }, [message, autoHideMs, onClose]);

  if (!message) return null;

  return (
    <div
      role="status"
      className={`alert-success relative overflow-hidden rounded-xl border border-emerald-400/55 bg-emerald-950/90 px-4 py-3 text-sm text-emerald-50 backdrop-blur-md ${className}`}
    >
      <div className="flex items-center gap-3">
        <CheckCircle2 className="alert-success-icon h-4 w-4 shrink-0 text-emerald-400" />
        <p className="flex-1 font-medium leading-snug">{message}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="alert-success-close inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="absolute right-0 bottom-0 left-0 h-0.5 bg-emerald-500/20">
        <div key={message} className="animate-shrink-5s h-full bg-emerald-400" />
      </div>
    </div>
  );
};
