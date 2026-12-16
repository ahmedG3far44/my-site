'use client';

import React from 'react';

interface BaseFieldProps {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
}

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    BaseFieldProps {
  rightSlot?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  required,
  rightSlot,
  className = '',
  id,
  readOnly,
  disabled,
  ...rest
}) => {
  const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-slate-300">
          {label}
          {required && <span className="ml-1 text-rose-400">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          readOnly={readOnly}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-lg border bg-slate-950/75 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none focus:ring-2 ${
            rightSlot ? 'pr-10' : ''
          } ${
            error
              ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
              : 'border-slate-700/80 focus:border-sky-400 focus:ring-sky-500/25'
          } ${
            readOnly || disabled ? 'cursor-not-allowed opacity-65' : ''
          } ${className}`}
          {...rest}
        />
        {rightSlot && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2">{rightSlot}</div>
        )}
      </div>
      {error ? (
        <p className="text-xs font-medium text-rose-400">{error}</p>
      ) : (
        helperText && <p className="text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  );
};

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    BaseFieldProps {}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  helperText,
  required,
  className = '',
  id,
  readOnly,
  disabled,
  ...rest
}) => {
  const fieldId = id || (label ? `textarea-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-xs font-medium text-slate-300">
          {label}
          {required && <span className="ml-1 text-rose-400">*</span>}
        </label>
      )}
      <textarea
        id={fieldId}
        readOnly={readOnly}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border bg-slate-950/75 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none focus:ring-2 ${
          error
            ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
            : 'border-slate-700/80 focus:border-sky-400 focus:ring-sky-500/25'
        } ${
          readOnly || disabled ? 'cursor-not-allowed opacity-65' : ''
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs font-medium text-rose-400">{error}</p>
      ) : (
        helperText && <p className="text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  );
};

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement>,
    BaseFieldProps {
  options: { label: string; value: string }[];
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  helperText,
  required,
  options,
  className = '',
  id,
  disabled,
  ...rest
}) => {
  const fieldId = id || (label ? `select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-xs font-medium text-slate-300">
          {label}
          {required && <span className="ml-1 text-rose-400">*</span>}
        </label>
      )}
      <select
        id={fieldId}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border bg-slate-950/75 px-3 py-2 text-sm text-slate-100 transition focus:outline-none focus:ring-2 ${
          error
            ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
            : 'border-slate-700/80 focus:border-sky-400 focus:ring-sky-500/25'
        } ${disabled ? 'cursor-not-allowed opacity-65' : ''} ${className}`}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-slate-900 text-slate-100">
            {opt.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="text-xs font-medium text-rose-400">{error}</p>
      ) : (
        helperText && <p className="text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  );
};

interface ToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export const Toggle: React.FC<ToggleProps> = ({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}) => {
  return (
    <label
      className={`flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 ${
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-slate-700'
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-200">{label}</p>
        {description && <p className="text-xs text-slate-400">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-sky-500' : 'bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </label>
  );
};
