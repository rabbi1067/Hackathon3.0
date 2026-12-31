"use client";

import React, { useState } from "react";
import { useApp } from "@/shared/components/AppContext";

export interface ChartDatum {
  label: string;
  value: number;
  color?: string;
}

function ChartDataTable({ title, rows }: { title: string; rows: ChartDatum[] }) {
  const { lang } = useApp();
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-xs font-semibold text-[var(--color-brand-primary)]">
        {lang === "bn" ? "তথ্যের টেবিল" : "Data table"}
      </summary>
      <table className="mt-2 w-full text-left text-xs">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr className="border-b border-[var(--color-border)]">
            <th scope="col" className="py-1 pr-3">Label</th>
            <th scope="col" className="py-1 text-right">Value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-[var(--color-border)]">
              <td className="py-1 pr-3">{r.label}</td>
              <td className="py-1 text-right font-semibold">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function TrendAreaChart({
  title,
  subtitle,
  points,
  color = "var(--color-brand-primary)",
}: {
  title: string;
  subtitle?: string;
  points: ChartDatum[];
  color?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = 190;
  const padX = 36;
  const padTop = 20;
  const padBottom = 34;
  const maxVal = Math.max(4, ...points.map((p) => p.value));
  const innerW = w - padX * 2;
  const innerH = h - padTop - padBottom;

  const coords = points.map((p, i) => {
    const x = padX + (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
    const y = padTop + innerH - (p.value / maxVal) * innerH;
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${padTop + innerH} L ${coords[0].x} ${padTop + innerH} Z`
      : "";

  const gradId = `area-${title.replace(/\W+/g, "").toLowerCase()}`;

  return (
    <section className="saas-card min-w-0 p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[var(--color-text-primary)]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{subtitle}</p>}
        </div>
        {hoverIdx !== null && coords[hoverIdx] && (
          <span className="status-badge status-success text-[11px]">
            {coords[hoverIdx].label}: {coords[hoverIdx].value}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 h-48 w-full overflow-visible" role="group" aria-label={`${title}: ${points.map((p) => `${p.label} ${p.value}`).join(", ")}`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((t) => {
          const gy = padTop + innerH - t * innerH;
          return (
            <g key={t}>
              <line x1={padX} y1={gy} x2={w - padX} y2={gy} stroke="var(--color-border)" strokeDasharray="3 3" />
              <text x={padX - 8} y={gy + 4} textAnchor="end" fontSize="10" fill="var(--color-text-muted)">
                {Math.round(t * maxVal)}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {linePath && <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}

        {coords.map((c, i) => (
          <g
            key={c.label}
            className="cursor-pointer"
            tabIndex={0}
            role="img"
            aria-label={`${c.label}: ${c.value}`}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            onFocus={() => setHoverIdx(i)}
            onBlur={() => setHoverIdx(null)}
          >
            <circle cx={c.x} cy={c.y} r={hoverIdx === i ? 6 : 4} fill="var(--color-surface)" stroke={color} strokeWidth="2.5" />
            <text x={c.x} y={h - 10} textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
              {c.label}
            </text>
          </g>
        ))}
      </svg>
      <ChartDataTable title={title} rows={points} />
    </section>
  );
}

export function StatusBarChart({ title, data }: { title: string; data: ChartDatum[] }) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const w = 440;
  const h = 190;
  const padX = 28;
  const padTop = 20;
  const padBottom = 36;
  const innerW = w - padX * 2;
  const innerH = h - padTop - padBottom;
  const slot = innerW / Math.max(1, data.length);
  const barW = Math.min(44, slot * 0.56);

  return (
    <section className="saas-card min-w-0 p-5">
      <h3 className="text-sm font-bold text-[var(--color-text-primary)]">{title}</h3>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 h-48 w-full" role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
        {[0, 0.5, 1].map((t) => {
          const gy = padTop + innerH - t * innerH;
          return <line key={t} x1={padX} y1={gy} x2={w - padX} y2={gy} stroke="var(--color-border)" strokeDasharray="3 3" />;
        })}
        {data.map((d, i) => {
          const bh = Math.max(d.value > 0 ? 8 : 2, (d.value / maxVal) * innerH);
          const x = padX + i * slot + (slot - barW) / 2;
          const y = padTop + innerH - bh;
          return (
            <g key={d.label}>
              <rect x={x} y={y} width={barW} height={bh} rx="6" fill={d.color ?? "var(--color-brand-primary)"} />
              <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-text-primary)">
                {d.value}
              </text>
              <text x={x + barW / 2} y={h - 12} textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      <ChartDataTable title={title} rows={data} />
    </section>
  );
}

export function DonutRingChart({
  title,
  centerValue,
  centerLabel,
  segments,
}: {
  title: string;
  centerValue: string | number;
  centerLabel: string;
  segments: ChartDatum[];
}) {
  const r = 42;
  const circ = 2 * Math.PI * r;
  const total = Math.max(1, segments.reduce((acc, s) => acc + s.value, 0));
  let offset = 0;

  return (
    <section className="saas-card flex min-w-0 flex-col p-5">
      <h3 className="text-sm font-bold text-[var(--color-text-primary)]">{title}</h3>
      <div className="mt-4 flex flex-1 flex-wrap items-center justify-center gap-6">
        <div className="relative h-40 w-40 shrink-0">
          <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90" role="img" aria-label={`${title}: ${segments.map((seg) => `${seg.label} ${seg.value}`).join(", ")}`}>
            <circle cx="55" cy="55" r={r} fill="none" stroke="var(--color-bg-elevated)" strokeWidth="14" />
            {segments.map((s) => {
              const frac = s.value / total;
              const dash = frac * circ;
              const currentOffset = offset;
              offset += dash;
              if (s.value <= 0) return null;
              return (
                <circle
                  key={s.label}
                  cx="55"
                  cy="55"
                  r={r}
                  fill="none"
                  stroke={s.color ?? "var(--color-brand-primary)"}
                  strokeWidth="14"
                  strokeDasharray={`${dash} ${circ - dash}`}
                  strokeDashoffset={-currentOffset}
                  strokeLinecap="butt"
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-bold text-[var(--color-text-primary)]">{centerValue}</span>
            <span className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">{centerLabel}</span>
          </div>
        </div>

        <ul className="space-y-2 text-xs">
          {segments.map((s) => (
            <li key={s.label} className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color ?? "var(--color-brand-primary)" }} />
              <span className="text-[var(--color-text-secondary)]">{s.label}</span>
              <span className="ml-auto font-bold text-[var(--color-text-primary)]">{s.value}</span>
            </li>
          ))}
        </ul>
      </div>
      <ChartDataTable title={title} rows={segments} />
    </section>
  );
}

export function HorizontalMeterList({
  title,
  items,
  total,
}: {
  title: string;
  items: ChartDatum[];
  total: number;
}) {
  const denom = Math.max(1, total);
  return (
    <section className="saas-card min-w-0 space-y-4 p-5">
      <h3 className="text-sm font-bold text-[var(--color-text-primary)]">{title}</h3>
      {items.map((item) => {
        const pct = Math.round((item.value / denom) * 100);
        return (
          <div key={item.label}>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[var(--color-text-secondary)]">{item.label}</span>
              <span className="text-[var(--color-text-primary)]">{item.value} ({pct}%)</span>
            </div>
            <div
              className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--color-bg-elevated)]"
              role="progressbar"
              aria-label={item.label}
              aria-valuenow={item.value}
              aria-valuemin={0}
              aria-valuemax={denom}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${item.value > 0 ? Math.max(pct, 6) : 0}%`,
                  backgroundColor: item.color ?? "var(--color-brand-primary)",
                }}
              />
            </div>
          </div>
        );
      })}
      <ChartDataTable title={title} rows={items} />
    </section>
  );
}
