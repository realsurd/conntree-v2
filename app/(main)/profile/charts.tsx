"use client";

import { useId, useState } from "react";
import { SiAlgorand } from "react-icons/si";
import type { IAnalyticsPoint } from "@/interface/profile.interface";
import { useContainerWidth } from "@/hooks/use-container-width";
import { formatCount } from "@/utils/format";
import { ORANGE_GRADIENT } from "./profile-rewards";

// The three charts of the Analytics tab, drawn as plain SVG so the app does
// not need a chart library: an area chart, a bar chart and a line chart that
// share one frame (axes, grid, ticks, labels) and one hover/focus tooltip.

const SERIES = "#FF8A00";
const AXIS = "#71717A";
const GRID = "#222225";
const SURFACE = "#151515";

// Space around the plot: room for the y labels on the left and the x labels
// below, and for the last x label to overhang on the right.
const MARGIN = { top: 10, right: 24, bottom: 35, left: 65 };
const TICK = 6;

type ChartKind = "area" | "bar" | "line";

export interface ChartProps {
  points: IAnalyticsPoint[];
  height: number;
  /** What the chart shows, for assistive technology: "Weekly engagement". */
  title: string;
  /** Unit read with each value: "interactions", "followers". */
  unit: string;
  /** Show the Algorand mark next to the value, as on the reward badges. */
  token?: boolean;
}

interface Frame {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** A tick step of 1, 2, 2.5, 3, 4, 5, 6 or 8 times a power of ten. */
const niceStep = (rough: number) => {
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = [1, 2, 2.5, 3, 4, 5, 6, 8, 10].find((c) => c * power >= rough);
  return Number(((unit ?? 10) * power).toPrecision(12));
};

/** Four equal intervals from 0 to a round number just above the maximum. */
const scaleFor = (values: number[]) => {
  const max = Math.max(0, ...values);
  const step = max > 0 ? niceStep(max / 4) : 1;
  const ticks = [0, 1, 2, 3, 4].map((i) => Number((i * step).toPrecision(12)));
  return { top: step * 4, ticks };
};

/** Smooth path through the points that never overshoots them. */
const monotonePath = (pts: { x: number; y: number }[]) => {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) return `M${pts[0].x},${pts[0].y}`;

  const dx = pts.slice(1).map((p, i) => p.x - pts[i].x);
  const slope = pts.slice(1).map((p, i) => (p.y - pts[i].y) / dx[i]);
  const tangent = pts.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === n - 1) return slope[n - 2];
    return slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  });

  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      tangent[i] = k * a * slope[i];
      tangent[i + 1] = k * b * slope[i];
    }
  }

  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i].x + h},${pts[i].y + h * tangent[i]} ${pts[i + 1].x - h},${
      pts[i + 1].y - h * tangent[i + 1]
    } ${pts[i + 1].x},${pts[i + 1].y}`;
  }
  return d;
};

/** Top corners rounded, bottom flat on the axis. */
const barPath = (x: number, y: number, w: number, h: number) => {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${
    x + w
  },${y} ${x + w},${y + r} V${y + h} Z`;
};

const Tooltip = ({
  point,
  unit,
  token,
  x,
  y,
  width,
}: {
  point: IAnalyticsPoint;
  unit: string;
  token: boolean;
  x: number;
  y: number;
  width: number;
}) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute z-10 flex -translate-x-1/2 flex-col items-center gap-1 rounded-2xl bg-[#151515]/90 p-2 shadow-lg ring-1 ring-white/10 backdrop-blur-sm"
    style={{
      left: Math.min(Math.max(x, 52), width - 52),
      top: Math.max(y - 72, 0),
    }}
  >
    <span className="whitespace-nowrap text-xs font-semibold text-[#FCFCFC]">
      {point.label}
    </span>
    <span
      className="flex items-center gap-1 rounded-full bg-[#FB8501]/10 px-1.5 py-0.5"
      title={`${point.value} ${unit}`}
    >
      {token && (
        <span className="grid size-[18px] place-items-center rounded-full bg-[#FB8501]/10 text-[#FB8500]">
          <SiAlgorand size={13} aria-hidden="true" />
        </span>
      )}
      <span
        className="bg-clip-text font-goodtiming text-[13px] leading-4 text-transparent"
        style={{ backgroundImage: ORANGE_GRADIENT }}
      >
        {formatCount(point.value)}
      </span>
    </span>
  </div>
);

const Chart = ({
  kind,
  points,
  height,
  title,
  unit,
  token = false,
}: ChartProps & { kind: ChartKind }) => {
  const [ref, width] = useContainerWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  // useId() wraps its ids in colons, which url(#…) does not like.
  const gradientId = `chart-fill-${useId().replace(/:/g, "")}`;

  const frame: Frame = {
    x0: MARGIN.left,
    x1: Math.max(width - MARGIN.right, MARGIN.left + 1),
    y0: MARGIN.top,
    y1: height - MARGIN.bottom,
  };
  const { top, ticks } = scaleFor(points.map((p) => p.value));
  const plotWidth = frame.x1 - frame.x0;
  const plotHeight = frame.y1 - frame.y0;
  const yFor = (value: number) => frame.y1 - (value / top) * plotHeight;

  // Lines put the first and last point on the plot's edges; bars get a slot
  // each, with the bar taking 80% of it, and are centred in their slot.
  const slot = kind === "bar" ? plotWidth / points.length : 0;
  const xFor = (i: number) =>
    kind === "bar"
      ? frame.x0 + slot * (i + 0.5)
      : points.length === 1
        ? frame.x0 + plotWidth / 2
        : frame.x0 + (plotWidth * i) / (points.length - 1);
  const positioned = points.map((p, i) => ({ x: xFor(i), y: yFor(p.value) }));
  const linePath = monotonePath(positioned);
  const last = positioned[positioned.length - 1];
  const areaPath =
    positioned.length > 1
      ? `${linePath} L${last.x},${frame.y1} L${positioned[0].x},${frame.y1} Z`
      : "";

  // Each point owns the strip of the plot nearest to it, so the pointer does
  // not have to hit the line or the bar exactly.
  const strips = positioned.map((p, i) => {
    const prev = i === 0 ? frame.x0 : (positioned[i - 1].x + p.x) / 2;
    const next =
      i === positioned.length - 1 ? frame.x1 : (p.x + positioned[i + 1].x) / 2;
    return { x: prev, width: next - prev };
  });

  const activePoint = active === null ? undefined : positioned[active];

  const description = points
    .map((p) => `${p.label} ${formatCount(p.value)}`)
    .join(", ");

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`${title}: ${description}`}
          className="block overflow-visible"
          onMouseLeave={() => setActive(null)}
        >
          {kind === "area" && (
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={SERIES} stopOpacity={0.2} />
                <stop offset="100%" stopColor={SERIES} stopOpacity={0} />
              </linearGradient>
            </defs>
          )}

          {/* Grid, axes and ticks. */}
          <g aria-hidden="true" shapeRendering="crispEdges">
            {ticks.map((tick) => (
              <line
                key={`grid-y-${tick}`}
                x1={frame.x0}
                x2={frame.x1}
                y1={yFor(tick)}
                y2={yFor(tick)}
                stroke={GRID}
                strokeDasharray="3 3"
              />
            ))}
            {positioned.map((p, i) => (
              <line
                key={`grid-x-${i}`}
                x1={p.x}
                x2={p.x}
                y1={frame.y0}
                y2={frame.y1}
                stroke={GRID}
                strokeDasharray="3 3"
              />
            ))}
            <line
              x1={frame.x0}
              x2={frame.x0}
              y1={frame.y0}
              y2={frame.y1}
              stroke={AXIS}
            />
            <line
              x1={frame.x0}
              x2={frame.x1}
              y1={frame.y1}
              y2={frame.y1}
              stroke={AXIS}
            />
            {ticks.map((tick) => (
              <line
                key={`tick-y-${tick}`}
                x1={frame.x0 - TICK}
                x2={frame.x0}
                y1={yFor(tick)}
                y2={yFor(tick)}
                stroke={AXIS}
              />
            ))}
            {positioned.map((p, i) => (
              <line
                key={`tick-x-${i}`}
                x1={p.x}
                x2={p.x}
                y1={frame.y1}
                y2={frame.y1 + TICK}
                stroke={AXIS}
              />
            ))}
          </g>

          {/* Axis labels. */}
          <g aria-hidden="true" className="fill-[#A1A1AA] text-xs">
            {ticks.map((tick) => (
              <text
                key={`label-y-${tick}`}
                x={frame.x0 - TICK - 4}
                y={yFor(tick)}
                dominantBaseline="middle"
                textAnchor="end"
              >
                {formatCount(tick)}
              </text>
            ))}
            {positioned.map((p, i) => (
              <text
                key={`label-x-${i}`}
                x={p.x}
                y={frame.y1 + TICK + 14}
                textAnchor="middle"
              >
                {points[i].label}
              </text>
            ))}
          </g>

          {/* The series. */}
          {kind === "area" && areaPath && (
            <path d={areaPath} fill={`url(#${gradientId})`} />
          )}
          {kind !== "bar" && (
            <path
              d={linePath}
              fill="none"
              stroke={SERIES}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {kind === "bar" &&
            positioned.map((p, i) => (
              <path
                key={`bar-${i}`}
                d={barPath(p.x - slot * 0.4, p.y, slot * 0.8, frame.y1 - p.y)}
                fill={SERIES}
                fillOpacity={active === null || active === i ? 1 : 0.6}
              />
            ))}
          {kind === "line" &&
            positioned.map((p, i) => (
              <circle key={`dot-${i}`} cx={p.x} cy={p.y} r={5} fill={SERIES} />
            ))}

          {/* Hover / focus indicator. */}
          {activePoint && kind !== "bar" && (
            <g aria-hidden="true">
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={frame.y0}
                y2={frame.y1}
                stroke="#A1A1AA"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r={6}
                fill={SERIES}
                stroke={SURFACE}
                strokeWidth={2}
              />
            </g>
          )}

          {/* Hit areas: one strip per point, reachable with the keyboard. */}
          {strips.map((strip, i) => (
            <rect
              key={`hit-${i}`}
              x={strip.x}
              y={frame.y0}
              width={strip.width}
              height={plotHeight}
              fill="transparent"
              tabIndex={0}
              role="img"
              aria-label={`${points[i].label}: ${points[i].value} ${unit}`}
              className="outline-none focus-visible:stroke-[#FB8500]"
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            />
          ))}
        </svg>
      )}

      {active !== null && activePoint && width > 0 && (
        <Tooltip
          point={points[active]}
          unit={unit}
          token={token}
          x={activePoint.x}
          y={activePoint.y}
          width={width}
        />
      )}
    </div>
  );
};

export const AreaChart = (props: ChartProps) => (
  <Chart kind="area" {...props} />
);
export const BarChart = (props: ChartProps) => <Chart kind="bar" {...props} />;
export const LineChart = (props: ChartProps) => (
  <Chart kind="line" {...props} />
);
