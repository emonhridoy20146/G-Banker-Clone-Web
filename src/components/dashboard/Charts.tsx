import { toNumber } from "@/lib/util";

export interface Series {
  key: string;
  label: string;
  color: string;
}

function niceMax(max: number): number {
  if (max <= 0) return 100;
  const pow = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= max) return m * pow;
  return 10 * pow;
}

/** Grouped bar chart (one group per year). */
export function BarChart({ data, series, xKey, xLabel }: { data: Record<string, unknown>[]; series: Series[]; xKey: string; xLabel: string }) {
  const W = 640;
  const H = 260;
  const left = 46;
  const bottom = 46;
  const top = 12;
  const plotW = W - left - 10;
  const plotH = H - top - bottom;
  const max = niceMax(Math.max(0, ...data.flatMap((d) => series.map((s) => toNumber(d[s.key])))));
  const groupW = data.length ? plotW / data.length : plotW;
  const barW = Math.min(28, (groupW * 0.7) / series.length);
  const ticks = [0, 0.5, 1];
  return (
    <div className="chart-flex">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Year wise Disbursement, Repayment and Savings">
        {ticks.map((t) => {
          const y = top + plotH - t * plotH;
          return (
            <g key={t}>
              <line x1={left} x2={W - 10} y1={y} y2={y} stroke={t === 0 ? "#333" : "#ccc"} strokeWidth={1} />
              <text x={left - 8} y={y + 4} textAnchor="end" fontSize={12} fill="#555">
                {(max * t).toLocaleString("en-US")}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const start = left + i * groupW + (groupW - barW * series.length) / 2;
          return (
            <g key={String(d[xKey])}>
              {series.map((s, j) => {
                const h = (toNumber(d[s.key]) / max) * plotH;
                return (
                  <rect key={s.key} x={start + j * barW} y={top + plotH - h} width={barW - 1} height={h} fill={s.color}>
                    <title>{`${s.label}: ${toNumber(d[s.key]).toLocaleString("en-US")}`}</title>
                  </rect>
                );
              })}
              <text x={left + i * groupW + groupW / 2} y={top + plotH + 18} textAnchor="middle" fontSize={12} fill="#555">
                {String(d[xKey])}
              </text>
            </g>
          );
        })}
        <text x={left + plotW / 2} y={H - 6} textAnchor="middle" fontSize={12} fill="#333">
          {xLabel}
        </text>
      </svg>
      <ul className="legend">
        {series.map((s) => (
          <li key={s.key}>
            <i style={{ background: s.color }} />
            {s.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface Slice {
  label: string;
  value: number;
  color: string;
}

export function PieChart({ slices }: { slices: Slice[] }) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  const r = 80;
  const c = 100;
  // Angles are accumulated up front so rendering stays free of mutation.
  const arcs = slices
    .filter((s) => total > 0 && s.value > 0)
    .map((s, i, list) => {
      const from = (list.slice(0, i).reduce((a, x) => a + x.value, 0) / total) * 2 * Math.PI - Math.PI / 2;
      const sweep = (s.value / total) * 2 * Math.PI;
      const to = from + sweep;
      const mid = from + sweep / 2;
      const point = (a: number, radius: number) => `${c + radius * Math.cos(a)} ${c + radius * Math.sin(a)}`;
      const path =
        sweep >= 2 * Math.PI - 1e-9
          ? `M ${c - r} ${c} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0`
          : `M ${c} ${c} L ${point(from, r)} A ${r} ${r} 0 ${sweep > Math.PI ? 1 : 0} 1 ${point(to, r)} Z`;
      const [lx, ly] = point(mid, r * 0.6).split(" ").map(Number);
      return { ...s, path, lx, ly, pct: (s.value / total) * 100 };
    });
  return (
    <div className="chart-flex">
      <svg viewBox="0 0 200 200" style={{ maxWidth: 260, margin: "0 auto" }} role="img" aria-label="Member, Borrower and Dorment Ratio">
        {total === 0 && <circle cx={c} cy={c} r={r} fill="#eee" />}
        {arcs.map((a) => (
          <g key={a.label}>
            <path d={a.path} fill={a.color}>
              <title>{`${a.label}: ${a.value}`}</title>
            </path>
            <text x={a.lx} y={a.ly + 4} textAnchor="middle" fontSize={11} fill="#fff">
              {a.pct.toFixed(1)}%
            </text>
          </g>
        ))}
      </svg>
      <ul className="legend">
        {slices.map((s) => (
          <li key={s.label}>
            <i style={{ background: s.color, borderRadius: "50%" }} />
            {s.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
