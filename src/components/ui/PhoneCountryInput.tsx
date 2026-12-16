'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import {
  getCountryFlagUrl,
  getPhoneCountryByIso,
  PHONE_COUNTRIES,
  PhoneCountryOption,
} from '../../data/phoneCountries';

interface PhoneCountryInputProps {
  label?: string;
  required?: boolean;
  countryIso: string;
  localNumber: string;
  disabled?: boolean;
  error?: string;
  onCountryChange: (country: PhoneCountryOption) => void;
  onLocalNumberChange: (value: string) => void;
}

export const PhoneCountryInput: React.FC<PhoneCountryInputProps> = ({
  label = 'Phone / WhatsApp Number',
  required = false,
  countryIso,
  localNumber,
  disabled = false,
  error,
  onCountryChange,
  onLocalNumberChange,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const selected = useMemo(() => getPhoneCountryByIso(countryIso), [countryIso]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PHONE_COUNTRIES;
    return PHONE_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso.toLowerCase().includes(q) ||
        c.dialCode.includes(q)
    );
  }, [search]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => searchRef.current?.focus(), 20);
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className="w-full space-y-1.5">
      {label && (
        <label className="block text-xs font-medium tracking-wide text-slate-300">
          {label}
          {required && <span className="ml-1 text-rose-400">*</span>}
        </label>
      )}

      <div className="relative flex items-stretch gap-1.5">
        {/* Country Flag + Dial Code Selector */}
        <div className="relative shrink-0">
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setOpen((prev) => !prev);
              setSearch('');
            }}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={`Select country code (${selected.name} ${selected.dialCode})`}
            className={`flex h-full min-h-[38px] items-center gap-2 rounded-lg border bg-slate-950/75 px-2.5 py-2 font-mono text-xs text-slate-100 transition focus:outline-none focus:ring-2 disabled:opacity-60 ${
              error
                ? 'border-rose-500/80 focus:border-rose-400 focus:ring-rose-500/25'
                : 'border-slate-700/80 hover:border-slate-500 focus:border-sky-400 focus:ring-sky-500/25'
            }`}
          >
            <img
              src={getCountryFlagUrl(selected.iso)}
              alt={selected.iso}
              width={20}
              height={14}
              loading="lazy"
              className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-white/15"
            />
            <span className="font-semibold">{selected.dialCode}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 opacity-70 transition-transform duration-150 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>

          {open && (
            <div
              role="listbox"
              aria-label="Country dial codes"
              className="terminal-surface absolute top-full left-0 z-50 mt-1.5 w-64 overflow-hidden shadow-2xl"
            >
              <div className="border-b border-white/10 p-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 opacity-55" />
                  <input
                    ref={searchRef}
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search country or +code..."
                    className="w-full rounded-md border border-white/15 bg-black/40 py-1.5 pr-2.5 pl-8 font-mono text-xs text-inherit placeholder:opacity-50 focus:border-[var(--terminal-accent)] focus:outline-none"
                  />
                </div>
              </div>

              <ul className="terminal-scroll max-h-56 overflow-y-auto py-1">
                {filtered.length === 0 ? (
                  <li className="px-3 py-2 text-center font-mono text-[11px] opacity-60">
                    No matching countries
                  </li>
                ) : (
                  filtered.map((country) => {
                    const isSelected = country.iso === selected.iso;
                    return (
                      <li key={country.iso}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            onCountryChange(country);
                            setOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition ${
                            isSelected
                              ? 'terminal-accent-soft font-semibold'
                              : 'hover:bg-white/[0.08]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <img
                              src={getCountryFlagUrl(country.iso)}
                              alt={country.iso}
                              width={20}
                              height={14}
                              loading="lazy"
                              className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-white/15"
                            />
                            <span className="truncate">{country.name}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] opacity-80">
                            {country.dialCode}
                          </span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          )}
        </div>

        {/* Local Phone Number Input with Country-Specific Placeholder */}
        <input
          type="tel"
          inputMode="tel"
          disabled={disabled}
          value={localNumber}
          placeholder={selected.placeholder}
          onChange={(e) => {
            const sanitized = e.target.value.replace(/[^\d\s()-]/g, '').slice(0, 22);
            onLocalNumberChange(sanitized);
          }}
          className={`min-w-0 flex-1 rounded-lg border bg-slate-950/75 px-3 py-2 font-mono text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none focus:ring-2 disabled:opacity-60 ${
            error
              ? 'border-rose-500/80 focus:border-rose-400 focus:ring-rose-500/25'
              : 'border-slate-700/80 focus:border-sky-400 focus:ring-sky-500/25'
          }`}
        />
      </div>

      {error ? (
        <p className="text-xs font-medium text-rose-400" role="alert">
          {error}
        </p>
      ) : (
        <p className="font-mono text-[11px] opacity-65">
          {selected.exampleHint} · Full:{' '}
          <span className="opacity-90">
            {selected.dialCode} {localNumber.trim() || selected.placeholder}
          </span>
        </p>
      )}
    </div>
  );
};
