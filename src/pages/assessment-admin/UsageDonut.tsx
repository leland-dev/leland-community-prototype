// "How often your people use AI", Everyone view: a large donut on the right
// with its key on the left. Segments run clockwise from 12 o'clock with a small
// gap between them, like the plan-mix donut on the coach's Earnings tab. The
// counts are sample data, spread so every answer has some people.
const ROWS = [
  { label: "Daily", count: 16, color: "#82ADEB" },
  { label: "Most days", count: 10, color: "#FFD96F" },
  { label: "Weekly", count: 6, color: "#923716" },
  { label: "Monthly", count: 4, color: "#EBD4B5" },
  { label: "Rarely", count: 3, color: "#869AA6" },
  { label: "Never", count: 2, color: "#E5E5E5" },
];

const SIZE = 260;
const THICKNESS = 44;
const GAP = 3;

export function UsageDonut() {
  const total = ROWS.reduce((sum, r) => sum + r.count, 0) || 1;
  const pct = (n: number) => Math.round((n / total) * 100);
  const r = (SIZE - THICKNESS) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
      <ul className="m-0 flex min-w-[220px] max-w-[360px] flex-1 list-none flex-col gap-3 p-0">
        {ROWS.map((row) => (
          <li
            key={row.label}
            className="flex items-center justify-between gap-4 text-[15px] leading-[1.4]"
          >
            <span className="flex items-center gap-2.5 text-gray-dark">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: row.color }}
              />
              {row.label}
            </span>
            <span className="tabular-nums text-gray-light">
              <span className="font-semibold text-gray-dark">
                {pct(row.count)}%
              </span>
              {` · ${row.count} ${row.count === 1 ? "person" : "people"}`}
            </span>
          </li>
        ))}
      </ul>
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="max-w-full shrink-0 -rotate-90"
        role="img"
        aria-label="How often: 16 daily, 10 most days, 6 weekly, 4 monthly, 3 rarely, 2 never"
        data-chart=""
      >
        {ROWS.filter((row) => row.count > 0).map((row) => {
          const len = (row.count / total) * c;
          const dash = Math.max(len - GAP, 0);
          const circle = (
            <circle
              key={row.label}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={r}
              fill="none"
              stroke={row.color}
              strokeWidth={THICKNESS}
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-offset}
              data-tt-v={`${row.label} · ${pct(row.count)}%`}
              data-tt={`${row.count} of the ${total} people`}
            />
          );
          offset += len;
          return circle;
        })}
      </svg>
    </div>
  );
}
