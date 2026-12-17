const base = { width: 14, height: 14, viewBox: "0 0 16 16", fill: "currentColor", "aria-hidden": true } as const;

export function HomeIcon() {
  return (
    <svg {...base}>
      <path d="M8 1.5 0.8 8h2v6h4V10h2.4v4h4V8h2z" />
    </svg>
  );
}

export function PlusCircleIcon({ open }: { open?: boolean }) {
  return (
    <svg {...base} width={11} height={11}>
      <circle cx="8" cy="8" r="8" />
      <rect x="3.5" y="7" width="9" height="2" fill="#fff" />
      {!open && <rect x="7" y="3.5" width="2" height="9" fill="#fff" />}
    </svg>
  );
}

export function EditIcon() {
  return (
    <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.3">
      <path d="M12.5 8.5V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1h5" />
      <path d="M6.5 9.5 7 7.4l6-6 1.6 1.6-6 6z" />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg {...base} fill="none" stroke="currentColor" strokeWidth="1.3">
      <path d="M2.5 4h11M6 4V2.5h4V4M3.8 4l.7 10h7l.7-10M6.5 6.5v5M9.5 6.5v5" />
    </svg>
  );
}

export function UserIcon() {
  return (
    <svg {...base}>
      <circle cx="8" cy="4.5" r="3.5" />
      <path d="M1 15c0-4 3-6 7-6s7 2 7 6z" />
    </svg>
  );
}
