"use client";

import { useRef } from "react";
import { formatDate } from "@/lib/format";

interface Props {
  id?: string;
  value: string | null | undefined;
  onChange: (value: string | null) => void;
  disabled?: boolean;
  placeholder?: string;
}

/** Shows dates as `17-Dec-2026` like the reference; the browser's own date picker does the picking. */
export function DateInput({ id, value, onChange, disabled, placeholder }: Props) {
  const native = useRef<HTMLInputElement>(null);
  const open = () => {
    if (disabled) return;
    try {
      native.current?.showPicker();
    } catch {
      native.current?.focus();
    }
  };
  return (
    <div className="date-wrap">
      <input
        id={id}
        className="form-control date-display"
        readOnly
        disabled={disabled}
        value={formatDate(value)}
        placeholder={placeholder}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
            e.preventDefault();
            open();
          } else if (e.key === "Backspace" || e.key === "Delete") onChange(null);
        }}
      />
      <input
        ref={native}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={value ? value.slice(0, 10) : ""}
        onChange={(e) => onChange(e.target.value || null)}
      />
    </div>
  );
}
