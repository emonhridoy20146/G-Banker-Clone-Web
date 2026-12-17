"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { toOption, type Option } from "@/lib/options";
import type { Row } from "@/lib/util";

interface Props {
  id?: string;
  /** Contract path that takes `?q=` (`members/search`, `purposes`, `acc-charts/search`). */
  source: string;
  value: string | number | null | undefined;
  /** Text for the current value (from the record's embedded object). */
  label?: string;
  onSelect: (option: Option | null) => void;
  /** Extra query parameters (`centerId`). */
  params?: Record<string, string | number | undefined | null>;
  disabled?: boolean;
  placeholder?: string;
}

/** Type-ahead picker: type a code or a name, pick from the suggestions. */
export function Autocomplete({ id, source, value, label, onSelect, params, disabled, placeholder }: Props) {
  const [text, setText] = useState<string | null>(null);
  const [picked, setPicked] = useState<Option | null>(null);
  const [items, setItems] = useState<Option[] | null>(null);
  const [active, setActive] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);
  const paramsKey = JSON.stringify(params ?? {});

  const hasValue = value !== null && value !== undefined && value !== "";
  const shown = text ?? (hasValue ? (picked && picked.value === value ? picked.label : (label ?? String(value))) : "");

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const search = (q: string) => {
    if (timer.current) clearTimeout(timer.current);
    if (!q.trim()) {
      setItems(null);
      return;
    }
    const mine = ++seq.current;
    timer.current = setTimeout(() => {
      api
        .get<Row[]>(source, { ...(JSON.parse(paramsKey) as Record<string, string>), q: q.trim(), pageSize: 20 })
        .then((rows) => {
          if (mine !== seq.current) return;
          setItems((rows ?? []).map(toOption));
          setActive(0);
        })
        .catch(() => mine === seq.current && setItems([]));
    }, 250);
  };

  const choose = (option: Option) => {
    setPicked(option);
    setText(null);
    setItems(null);
    onSelect(option);
  };

  return (
    <div className="autocomplete">
      <input
        id={id}
        className="form-control"
        autoComplete="off"
        disabled={disabled}
        placeholder={placeholder}
        value={shown}
        onChange={(e) => {
          setText(e.target.value);
          if (hasValue) onSelect(null);
          search(e.target.value);
        }}
        onBlur={() => {
          // Leave time for a click on a suggestion.
          setTimeout(() => {
            setItems(null);
            setText(null);
          }, 150);
        }}
        onKeyDown={(e) => {
          if (!items?.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, items.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            choose(items[active]);
          } else if (e.key === "Escape") setItems(null);
        }}
      />
      {items && (
        <ul className="autocomplete-list" role="listbox">
          {items.length === 0 && <li className="empty">No match found</li>}
          {items.map((item, i) => (
            <li
              key={String(item.value)}
              role="option"
              aria-selected={i === active}
              className={i === active ? "active" : undefined}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(item);
              }}
            >
              {item.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
