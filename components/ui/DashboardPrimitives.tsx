"use client";

import { useRef } from "react";
import type { ReactNode } from "react";
import { formatCommaDigits, getTodayISO } from "@/lib/format";

export const INPUT_CLASS =
  "w-full rounded-[3px] border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 transition focus:border-[#ed1e2c] focus:outline-none";

export const LABEL_CLASS = "mb-1.5 block text-xs font-medium text-neutral-600";

export const BUTTON_PRIMARY_CLASS =
  "rounded-[3px] bg-[#ed1e2c] text-white transition hover:bg-[#d41623] active:bg-[#ba121d] disabled:cursor-not-allowed disabled:opacity-45";

export const BUTTON_SECONDARY_CLASS =
  "rounded-[3px] border border-neutral-300 bg-white text-neutral-700 transition hover:bg-neutral-50 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-45";

interface CurrencyInputProps {
  value: string;
  onChange: (formattedValue: string) => void;
  className?: string;
  ariaLabel?: string;
  readOnly?: boolean;
}

export function CurrencyInput({
  value,
  onChange,
  className = "",
  ariaLabel,
  readOnly = false,
}: CurrencyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const selectionStart = e.target.selectionStart ?? raw.length;
    const digitsRight = raw.slice(selectionStart).replace(/\D/g, "").length;
    const formatted = formatCommaDigits(raw);

    onChange(formatted);

    window.requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      if (digitsRight === 0) {
        el.setSelectionRange(formatted.length, formatted.length);
        return;
      }
      let remaining = digitsRight;
      let cursor = formatted.length;
      for (let i = formatted.length - 1; i >= 0; i--) {
        if (/\d/.test(formatted[i])) {
          remaining -= 1;
          if (remaining === 0) {
            cursor = i;
            break;
          }
        }
      }
      el.setSelectionRange(cursor, cursor);
    });
  }

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      value={value}
      readOnly={readOnly}
      onChange={readOnly ? undefined : handleChange}
      aria-label={ariaLabel}
      className={`${INPUT_CLASS} tabular-nums ${
        readOnly ? "cursor-default bg-neutral-50 text-neutral-700" : ""
      } ${className}`.trim()}
    />
  );
}

interface SectionPanelProps {
  title: string;
  badge?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function SectionPanel({
  title,
  badge,
  actions,
  children,
  className = "",
}: SectionPanelProps) {
  return (
    <section className={className}>
      <div className="mb-4 flex flex-col gap-3 border-b border-neutral-300/70 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold tracking-tight text-neutral-900">{title}</h2>
          {badge}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <div>{children}</div>
    </section>
  );
}

interface EmptyStateProps {
  title: string;
}

export function EmptyState({ title }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-[3px] bg-neutral-100 text-neutral-400">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </div>
      <p className="text-xs font-medium text-neutral-400">{title}</p>
    </div>
  );
}

interface RowActionsProps {
  onEdit: () => void;
  onDelete: () => void;
  label: string;
}

export function RowActions({ onEdit, onDelete, label }: RowActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${label}`}
        className="rounded-[3px] px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
      >
        Edit
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Hapus ${label}`}
        className="rounded-[3px] px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-[#ed1e2c]/10 hover:text-[#ed1e2c]"
      >
        Hapus
      </button>
    </div>
  );
}

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  ariaLabel = "Cari",
  className = "w-full sm:w-56",
}: SearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <svg
        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="h-8 w-full rounded-[3px] border border-neutral-200 bg-white pl-8 pr-2.5 text-xs text-neutral-900 transition focus:border-[#ed1e2c] focus:outline-none"
      />
    </div>
  );
}

interface DateFilterBarProps {
  selectedDate: string;
  onChange: (date: string) => void;
  ariaLabel?: string;
}

export function DateFilterBar({
  selectedDate,
  onChange,
  ariaLabel = "Pilih tanggal",
}: DateFilterBarProps) {
  const today = getTodayISO();
  const isToday = selectedDate === today;
  const isAll = selectedDate === "";

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="date"
        value={selectedDate}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="rounded-[3px] border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 transition focus:border-[#ed1e2c] focus:outline-none"
      />
      {!isToday ? (
        <button
          type="button"
          onClick={() => onChange(today)}
          className={`${BUTTON_SECONDARY_CLASS} px-2.5 py-1.5 text-xs font-medium`}
        >
          Hari Ini
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => onChange(isAll ? today : "")}
        className={`rounded-[3px] px-2.5 py-1.5 text-xs font-medium transition ${
          isAll
            ? "bg-[#ed1e2c] text-white hover:bg-[#d41623]"
            : "border border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
        }`}
      >
        Semua
      </button>
    </div>
  );
}
