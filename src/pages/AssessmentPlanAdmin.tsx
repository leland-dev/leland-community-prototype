import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "../components/Button";
import cloudBg from "../assets/img/cloud-bg.png";
import settingsIcon from "../assets/icons/settings.svg?raw";
import {
  Anchor,
  ArcMeter,
  CheckBadge,
  InlineIcon,
  Meter,
  Tag,
  TopBar,
} from "./AssessmentPlan";

// AI assessment — the ADMIN view: an organization's roll-up of everyone's
// results, by department and by person. Mirrors the sections of the PM's
// prototype (landing-pages: /ai-inventory/admin/c/<id>) in the styling of the
// individual results page at /assessment-plan. Every number here is
// illustrative sample data. Throwaway route: /assessment-plan/admin.

// ── Shared styles (same values as /assessment-plan) ─────────────────────────
export const card =
  "scroll-mt-[94px] flex flex-col gap-6 rounded-2xl border border-gray-stroke bg-white p-6 sm:p-8";
export const cardTitle =
  "font-serif text-[32px] font-medium leading-[1.2] text-gray-dark";
export const sub = "text-[16px] leading-[1.5] text-gray-light";
export const small = "text-[13px] leading-[1.45] text-gray-light";
export const tileTitle = "text-[15px] font-semibold leading-[1.35] text-gray-dark";
export const panel = "rounded-2xl bg-gray-hover p-5";
export const bigStat =
  "font-serif text-[44px] font-medium leading-none text-gray-dark";
export const BLUE = "#80aced";
const RUST = "#94370c";
const SOLID_WHITE_HOVER = "hover:!bg-[#ececec]";

export const COMPANY = "Verizon";
export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

function scrollToId(id: string) {
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ── Bands ───────────────────────────────────────────────────────────────────
// The five levels a person (or the company) lands in, lowest to highest, on
// one pale-to-navy ramp. The same ramp colours the five depth rungs.
export const RAMP = ["#e4e9f1", "#b5cbf0", BLUE, "#3b6fd0", "#2c42a1"];
export const BANDS = [
  { key: "starter", name: "AI Starter" },
  { key: "explorer", name: "AI Explorer" },
  { key: "fluent", name: "AI Fluent" },
  { key: "proficient", name: "AI Proficient" },
  { key: "native", name: "AI-Native" },
] as const;
export type BandKey = (typeof BANDS)[number]["key"];
export const bandIndex = (k: BandKey) => BANDS.findIndex((b) => b.key === k);

// ── Sample data ─────────────────────────────────────────────────────────────
export const STATUS = { expected: 163, finished: 95, inProgress: 3, daysLeft: 11 };

// The nine principles: six about each person, three about the company.
const PRINCIPLES: {
  name: string;
  question: string;
  score: number;
  org?: boolean;
}[] = [
  {
    name: "Opportunity awareness",
    question:
      "Are we identifying what AI should take off our plates and knowing when to turn to it?",
    score: 3.4,
  },
  {
    name: "Workflow integration",
    question:
      "Is AI applied to real work across the core parts of each person's job?",
    score: 3.3,
  },
  {
    name: "Delegation depth",
    question:
      "How deep does our use of AI go, from one-off questions to automating recurring work?",
    score: 2.6,
  },
  {
    name: "Output judgement",
    question:
      "Do we critically evaluate what AI gives us, and take full ownership of its output?",
    score: 3.2,
  },
  {
    name: "Compounding impact",
    question:
      "Is AI taking the labour-intensive work so our people can focus on what needs them?",
    score: 2.8,
  },
  {
    name: "Strategic clarity",
    question:
      "Do our people understand how AI adoption aligns with our company strategy?",
    score: 3.0,
    org: true,
  },
  {
    name: "Infrastructure readiness",
    question:
      "Do our people have the tools, access, time and support to use AI effectively?",
    score: 3.5,
    org: true,
  },
  {
    name: "Shared learning",
    question:
      "As best practices emerge, do they spread so others can reuse and build on them?",
    score: 2.4,
    org: true,
  },
  {
    name: "Responsible use",
    question:
      "Do we use AI safely and compliantly within our policies, and feel confident doing it?",
    score: 3.6,
  },
];
export const COMPANY_SCORE = 3.1;
export const COMPANY_BAND: BandKey = "fluent";

// Each department's finished people by band (starter → native), the share who
// use AI daily, its average across the principles, and its strongest and
// lowest principle.
export type Dept = {
  key: string;
  name: string;
  counts: [number, number, number, number, number];
  daily: number;
  avg: number;
  band: BandKey;
  strongest: string;
  lowest: string;
};
export const DEPTS: Dept[] = [
  {
    key: "eng",
    name: "Engineering",
    counts: [1, 4, 8, 6, 3],
    daily: 86,
    avg: 3.7,
    band: "fluent",
    strongest: "Delegation depth",
    lowest: "Shared learning",
  },
  {
    key: "product",
    name: "Product",
    counts: [0, 3, 5, 4, 2],
    daily: 79,
    avg: 3.6,
    band: "fluent",
    strongest: "Opportunity awareness",
    lowest: "Output judgement",
  },
  {
    key: "marketing",
    name: "Marketing",
    counts: [1, 3, 5, 2, 1],
    daily: 67,
    avg: 3.2,
    band: "fluent",
    strongest: "Workflow integration",
    lowest: "Delegation depth",
  },
  {
    key: "sales",
    name: "Sales",
    counts: [3, 6, 5, 2, 0],
    daily: 50,
    avg: 2.9,
    band: "explorer",
    strongest: "Responsible use",
    lowest: "Shared learning",
  },
  {
    key: "support",
    name: "Customer Support",
    counts: [3, 5, 4, 1, 0],
    daily: 46,
    avg: 2.7,
    band: "explorer",
    strongest: "Responsible use",
    lowest: "Delegation depth",
  },
  {
    key: "finance",
    name: "Finance",
    counts: [2, 3, 2, 1, 0],
    daily: 38,
    avg: 2.5,
    band: "explorer",
    strongest: "Output judgement",
    lowest: "Responsible use",
  },
  {
    key: "ops",
    name: "Operations",
    counts: [1, 3, 2, 0, 0],
    daily: 33,
    avg: 2.5,
    band: "explorer",
    strongest: "Infrastructure readiness",
    lowest: "Compounding impact",
  },
  {
    key: "people",
    name: "People",
    counts: [1, 2, 1, 0, 0],
    daily: 25,
    avg: 2.3,
    band: "explorer",
    strongest: "Responsible use",
    lowest: "Workflow integration",
  },
];
export const deptN = (d: Dept) => d.counts.reduce((a, b) => a + b, 0);
export const SCORED = DEPTS.reduce((a, d) => a + deptN(d), 0);
export const BAND_TOTALS = BANDS.map((_, i) =>
  DEPTS.reduce((a, d) => a + d.counts[i], 0),
);

const FREQUENCY = [
  { label: "Daily", count: 58 },
  { label: "Most days", count: 21 },
  { label: "Weekly", count: 8 },
  { label: "Rarely", count: 6 },
  { label: "Never", count: 2 },
];
const ALL_DAILY = pct(FREQUENCY[0].count, SCORED);

const DEPTH_LEVELS = ["None", "A little", "Some", "Most", "All of it"];
const DEPTH = {
  deep: 61,
  usingAI: 89,
  ratingsN: 612,
  ratings: [14, 27, 29, 21, 9],
};

const STATEMENTS = [
  {
    text: "I understand how leadership thinks about AI and how it fits our strategy.",
    agree: 48,
  },
  { text: "My manager encourages me to use AI in my work.", agree: 71 },
  {
    text: "I feel comfortable experimenting with AI, even when it doesn't work out.",
    agree: 66,
  },
  { text: "I have access to the AI tools I need.", agree: 74 },
  { text: "I know where to go for help or ideas.", agree: 52 },
  {
    text: "I feel uncertain about how AI will affect my role.",
    agree: 39,
    negative: true,
  },
];

// Work areas per department, each with a rough "how deep" bias (0–1) that the
// sample distribution across the five rungs is built from.
const DEPT_AREAS: Record<string, [string, number][]> = {
  eng: [
    ["Writing and reviewing code", 0.85],
    ["Debugging and incident response", 0.6],
    ["Technical design docs", 0.55],
    ["Testing and QA", 0.7],
    ["Planning and estimation", 0.25],
  ],
  product: [
    ["Prototyping", 0.8],
    ["Writing specs and documents", 0.65],
    ["User research", 0.45],
    ["Roadmap and prioritization", 0.35],
    ["Stakeholder management", 0.2],
  ],
  marketing: [
    ["Campaign and content production", 0.7],
    ["Copywriting and editing", 0.75],
    ["Performance reporting", 0.4],
    ["Audience research", 0.45],
    ["Brand and creative review", 0.2],
  ],
  sales: [
    ["Account research", 0.6],
    ["Outreach and follow-ups", 0.5],
    ["Meeting prep and notes", 0.45],
    ["Proposals and quotes", 0.3],
    ["Forecasting and pipeline review", 0.15],
  ],
  support: [
    ["Drafting customer responses", 0.55],
    ["Summarizing cases", 0.5],
    ["Knowledge base articles", 0.4],
    ["Escalations", 0.15],
    ["Quality review", 0.2],
  ],
  finance: [
    ["Reporting and analysis", 0.35],
    ["Reconciliations", 0.15],
    ["Forecasting and budgeting", 0.25],
    ["Policy and memo writing", 0.5],
  ],
  ops: [
    ["Process documentation", 0.5],
    ["Vendor management", 0.2],
    ["Reporting and analysis", 0.3],
    ["Scheduling and logistics", 0.15],
  ],
  people: [
    ["Job descriptions and postings", 0.6],
    ["Policy and handbook writing", 0.4],
    ["Employee questions", 0.2],
    ["Performance cycle admin", 0.1],
  ],
};
// Spread n people across the five rungs, peaked at the rung the bias points to.
function spread(n: number, bias: number): number[] {
  const c = bias * 4;
  const w = [0, 1, 2, 3, 4].map((i) =>
    Math.max(0.06, 1 - Math.abs(i - c) / 2.2),
  );
  const sum = w.reduce((a, b) => a + b, 0);
  const counts = w.map((x) => Math.floor((n * x) / sum));
  counts[Math.round(c)] += n - counts.reduce((a, b) => a + b, 0);
  return counts;
}

export const COMPLIANCE = [
  {
    text: "Can you paste customer account details into an AI tool?",
    correct: 81,
    answer: "Only in approved tools, with identifying details removed",
  },
  {
    text: "Which AI tools are approved for work?",
    correct: 77,
    answer: "The tools on the approved list",
  },
  {
    text: "Who is responsible for work that AI helped produce?",
    correct: 88,
    answer: "The person who ships it",
  },
  {
    text: "Can an AI agent send messages to customers without review?",
    correct: 42,
    answer: "No. A person reviews first",
  },
];

const OPPORTUNITIES = [
  {
    area: "Customer follow-ups and responses",
    people: 31,
    depts: "Customer Support, Sales",
    help: 35,
    blocker: "Not sure what's allowed",
  },
  {
    area: "Reporting and analysis",
    people: 27,
    depts: "Finance, Operations, Marketing",
    help: 30,
    blocker: "Data lives in too many places",
  },
  {
    area: "Writing specs and documents",
    people: 24,
    depts: "Product, Engineering",
    help: 60,
    blocker: "No time to set it up",
  },
  {
    area: "Meeting prep and notes",
    people: 22,
    depts: "Sales, People, Product",
    help: 45,
    blocker: "No shared examples",
  },
  {
    area: "Campaign and content production",
    people: 14,
    depts: "Marketing",
    help: 55,
    blocker: "Review takes as long as writing",
  },
];

export const OBSTACLES = [
  { label: "Not sure what's allowed", count: 38 },
  { label: "No time to learn or set things up", count: 33 },
  { label: "Don't know where to start", count: 24 },
  { label: "Tools don't connect to our data", count: 19 },
  { label: "Don't trust the output", count: 12 },
];

const HOT_POCKETS = [
  ["Delegation depth", "Engineering"],
  ["Opportunity awareness", "Product"],
  ["Workflow integration", "Marketing"],
];
const COLD_POCKETS = [
  ["Shared learning", "Sales"],
  ["Delegation depth", "Customer Support"],
  ["Responsible use", "Finance"],
];
const STORY = {
  headline:
    "AI is a daily habit in Engineering and Product. Everywhere else, it's still used by hand and on small things.",
  columns: [
    [
      "Where we are",
      "Most people use AI most days, and the tools are in place. What's missing is depth: few have handed off recurring work, and what works in one team rarely reaches the next.",
    ],
    [
      "Hot pockets",
      "Engineering has agents running parts of code review and testing. Product ships working prototypes instead of specs.",
    ],
    [
      "Biggest gap",
      "Shared learning. Good practices stay with the person who found them, so Sales and Support are starting from zero.",
    ],
  ],
  moves: [
    ["Publish what's allowed, in one page, with examples.", "Responsible use"],
    [
      "Have Engineering and Product demo one workflow a month to the rest.",
      "Shared learning",
    ],
    [
      "Pick two recurring tasks in Support and Sales to automate end to end.",
      "Delegation depth",
    ],
  ],
};

const USE_CASES = [
  {
    label: "Draft customer replies from the case history",
    depts: [
      ["Customer Support", 9],
      ["Sales", 5],
    ],
  },
  {
    label: "Turn meeting notes into follow-ups and next steps",
    depts: [
      ["Sales", 6],
      ["Product", 4],
      ["People", 2],
    ],
  },
  {
    label: "Build a weekly report from the raw exports",
    depts: [
      ["Finance", 5],
      ["Operations", 4],
      ["Marketing", 2],
    ],
  },
  {
    label: "Go from interview notes to a first-draft spec",
    depts: [
      ["Product", 7],
      ["Engineering", 2],
    ],
  },
  {
    label: "Review a pull request before a person does",
    depts: [["Engineering", 8]],
  },
  {
    label: "Repurpose one campaign brief into every channel's copy",
    depts: [["Marketing", 6]],
  },
] as { label: string; depts: [string, number][] }[];

const TIME_GOES: {
  area: string;
  asked: number;
  options: [string, number][];
}[] = [
  {
    area: "Customer follow-ups and responses",
    asked: 26,
    options: [
      ["Finding the account history", 17],
      ["Writing the reply itself", 14],
      ["Checking policy before sending", 11],
      ["Logging it afterwards", 6],
    ],
  },
  {
    area: "Reporting and analysis",
    asked: 22,
    options: [
      ["Pulling data from several systems", 16],
      ["Cleaning and reconciling it", 13],
      ["Building the slides or summary", 9],
      ["Answering follow-up questions", 5],
    ],
  },
  {
    area: "Writing specs and documents",
    asked: 19,
    options: [
      ["Getting from notes to a first draft", 12],
      ["Rounds of review and edits", 11],
      ["Chasing input from others", 8],
    ],
  },
  {
    area: "Meeting prep and notes",
    asked: 17,
    options: [
      ["Reading up beforehand", 10],
      ["Writing up notes and actions", 10],
      ["Following up afterwards", 7],
    ],
  },
];

export const NEXT_90 = [
  [
    "Foundations for Finance, Operations and People",
    "12 people start at AI Starter. Begin with the basics and what's allowed.",
  ],
  [
    "Pair each team with a champion",
    "6 people already have AI running parts of their work: Engineering (3), Product (2), Marketing (1).",
  ],
  [
    "Clear the top blocker: what's allowed",
    "Named by 38 people so far, and the lowest-scoring policy question backs it up.",
  ],
];

// Everyone who finished: built from the department band counts above, with
// stand-in names. Deterministic, so the table is the same on every load.
export const FIRST = [
  "Maya", "Jordan", "Priya", "Sam", "Elena", "Marcus", "Hana", "Diego",
  "Ruth", "Owen", "Aisha", "Theo", "Nora", "Kofi", "Lena", "Ravi",
]; // prettier-ignore
export const LAST = [
  "Alvarez", "Brooks", "Chen", "Dalton", "Eze", "Fischer", "Gupta",
  "Hale", "Ibarra", "Jensen", "Kim", "Lowe", "Mbeki",
]; // prettier-ignore
const PERSON_PRINCIPLES = PRINCIPLES.filter((p) => !p.org).map((p) => p.name);
export type Person = {
  name: string;
  email: string;
  dept: Dept;
  band: BandKey;
  opportunity: string;
  completed: string;
};
export const PEOPLE: Person[] = (() => {
  const out: Person[] = [];
  let i = 0;
  for (const dept of DEPTS) {
    dept.counts.forEach((count, b) => {
      for (let k = 0; k < count; k++, i++) {
        const first = FIRST[(i * 5) % FIRST.length];
        const last = LAST[(i * 3) % LAST.length];
        const day = 24 + ((i * 5) % 13); // Nov 24 – Dec 6
        out.push({
          name: `${first} ${last}`,
          email: `${first}.${last}@example.com`.toLowerCase(),
          dept,
          band: BANDS[b].key,
          opportunity:
            PERSON_PRINCIPLES[(i * 7 + b) % PERSON_PRINCIPLES.length],
          completed: day <= 30 ? `Nov ${day}` : `Dec ${day - 30}`,
        });
      }
    });
  }
  // Highest level first, like the report reads.
  return out.sort((a, b) => bandIndex(b.band) - bandIndex(a.band));
})();

// ── Sidebar ─────────────────────────────────────────────────────────────────
type NavEntry = { label: string } | { id: string; text: string };
type NavGroup = { name: string; entries: NavEntry[] };

// The report is split across three tabs in the top bar. Each tab has its own
// sidebar cards; People is a single table, so it has no sidebar at all.
type TabId = "summary" | "departments" | "people";
const TABS: {
  id: TabId;
  label: string;
  title: string;
  sub: string;
  nav: NavGroup[];
}[] = [
  {
    id: "summary",
    label: "Summary",
    title: `${COMPANY}'s AI Inventory Report`,
    sub: "How your team uses AI today, and where it could do more.",
    nav: [
      {
        name: "Company results",
        entries: [
          { label: "Company results" },
          { id: "status", text: "Completion" },
          { id: "today", text: "Scorecard" },
          { label: "Breakdown" },
          { id: "depth", text: "Depth" },
          { id: "say", text: "What people say" },
          { id: "compliance", text: "Compliance" },
        ],
      },
      {
        name: "Opportunities",
        entries: [
          { label: "Opportunities" },
          { id: "opportunity", text: "Where the leverage is" },
          { id: "blockers", text: "What's in the way" },
          { id: "usecases", text: "Use cases" },
          { id: "time", text: "Where the time goes" },
          { id: "next", text: "Next 90 days" },
        ],
      },
    ],
  },
  {
    id: "departments",
    label: "Departments",
    title: "Departments",
    sub: "How each team compares: by level, by work area and by principle.",
    nav: [
      {
        name: "Departments",
        entries: [
          { label: "Departments" },
          { id: "teams", text: "Teams at a glance" },
          { id: "areas", text: "Area by area" },
          { id: "principles", text: "Principles by team" },
        ],
      },
    ],
  },
  {
    id: "people",
    label: "People",
    title: "People",
    sub: "Everyone who has finished, with their level and where to start.",
    nav: [],
  },
];
const navIds = (nav: NavGroup[]) =>
  nav.flatMap((g) => g.entries.flatMap((n) => ("id" in n ? [n.id] : [])));

// The tabs themselves: same active treatment as a sidebar row, as pills.
function Tabs({
  tab,
  onTab,
  className = "",
}: {
  tab: TabId;
  onTab: (t: TabId) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label="Report sections"
      className={`items-center gap-1 ${className}`}
    >
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={tab === t.id}
          onClick={() => onTab(t.id)}
          className={`rounded-full px-4 py-2 text-[15px] leading-[1.35] transition-colors ${
            tab === t.id
              ? "bg-[#222222]/5 font-semibold text-gray-dark"
              : "font-medium text-gray-light hover:text-gray-dark"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ── Small pieces ────────────────────────────────────────────────────────────
export function CardHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className={cardTitle}>{title}</h2>
      <p className={`${sub} max-w-[640px]`}>{children}</p>
    </div>
  );
}

// A big serif number with a line of context beside it.
export function Headline({
  stat,
  of,
  children,
}: {
  stat: ReactNode;
  of?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className={`${bigStat} whitespace-nowrap`}>
        {stat}
        {of && (
          <span className="font-sans text-[16px] font-normal text-[#767676]">
            {" "}
            {of}
          </span>
        )}
      </span>
      <span className="text-[15px] leading-[1.45] text-gray-light">
        {children}
      </span>
    </div>
  );
}

export function Bar({ value, color = BLUE }: { value: number; color?: string }) {
  return (
    <span className="block h-2 overflow-hidden rounded-full bg-[#222222]/10">
      <span
        className="block h-full rounded-full"
        style={{ width: `${value}%`, backgroundColor: color }}
      />
    </span>
  );
}

export function BandDot({ band }: { band: BandKey }) {
  return (
    <span
      className="h-2.5 w-2.5 shrink-0 rounded-full"
      style={{ backgroundColor: RAMP[bandIndex(band)] }}
    />
  );
}

// Donut with its legend: one stroked arc per item, clockwise from the top.
function Donut({
  title,
  items,
  onPick,
}: {
  title: string;
  items: { label: string; count: number; color: string }[];
  onPick?: (index: number) => void;
}) {
  const total = items.reduce((a, b) => a + b.count, 0);
  const C = 2 * Math.PI * 46;
  let at = 0;
  return (
    <div className="flex flex-col gap-4">
      <span className={tileTitle}>{title}</span>
      <div className="flex flex-wrap items-center gap-6">
        <svg
          viewBox="0 0 120 120"
          className="h-[132px] w-[132px] shrink-0"
          role="img"
          aria-label={items.map((x) => `${x.count} ${x.label}`).join(", ")}
        >
          {items.map((x) => {
            const share = total ? x.count / total : 0;
            const seg = (
              <circle
                key={x.label}
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke={x.color}
                strokeWidth="14"
                strokeDasharray={`${Math.max(0, share * C - 2)} ${C}`}
                strokeDashoffset={-at * C}
                transform="rotate(-90 60 60)"
              />
            );
            at += share;
            return share > 0 ? seg : null;
          })}
          <text
            x="60"
            y="69"
            textAnchor="middle"
            fontSize="26"
            className="fill-gray-dark font-serif font-medium"
          >
            {total}
          </text>
        </svg>
        <ul className="flex min-w-[200px] flex-1 flex-col gap-1">
          {items.map((x, i) => {
            const row = (
              <>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: x.color }}
                />
                <span className="flex-1 text-left">{x.label}</span>
                <span className="tabular-nums text-gray-light">
                  <span className="font-semibold text-gray-dark">
                    {x.count}
                  </span>
                  {" · "}
                  {pct(x.count, total)}%
                </span>
              </>
            );
            const rowClass =
              "flex w-full items-center gap-2.5 rounded-lg px-2 py-1 -mx-2 text-[14px] leading-[1.45] text-gray-dark";
            return (
              <li key={x.label}>
                {onPick ? (
                  <button
                    type="button"
                    onClick={() => onPick(i)}
                    className={`${rowClass} transition-colors hover:bg-gray-hover`}
                    title={`Show only the people at ${x.label}`}
                  >
                    {row}
                  </button>
                ) : (
                  <div className={rowClass}>{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

// ── Completion ──────────────────────────────────────────────────────────────
export function Completion() {
  const notStarted = STATUS.expected - STATUS.finished - STATUS.inProgress;
  const stats: [string, number, string, string][] = [
    [
      "Completed",
      STATUS.finished,
      `of ${STATUS.expected} · ${pct(STATUS.finished, STATUS.expected)}%`,
      RAMP[4],
    ],
    ["In progress", STATUS.inProgress, "started, not finished", BLUE],
    ["Not started", notStarted, "still to come", RAMP[0]],
  ];
  return (
    <section id="status" className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-[15px] leading-[1.45] text-gray-dark">
          <Tag tone="yellow">{STATUS.daysLeft} days left</Tag>
          <span>
            Due <span className="font-semibold">Dec 18, 2026</span>
          </span>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="dark"
            rounded="rounded-full"
            className="font-semibold"
          >
            Invite people
          </Button>
          <Button
            size="sm"
            variant="outline"
            rounded="rounded-full"
            className="font-semibold"
          >
            Manage
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-3 sm:gap-x-8">
        {stats.map(([label, n, note, color], i) => (
          <div
            key={label}
            className={`flex flex-col ${i > 0 ? "border-t border-gray-stroke pt-6 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0" : ""}`}
          >
            <span className={bigStat}>{n}</span>
            <span className={`mt-3 flex items-center gap-2 ${tileTitle}`}>
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              {label}
            </span>
            <span className={`mt-1 ${small}`}>{note}</span>
          </div>
        ))}
      </div>
      <div
        className="flex h-2 gap-0.5 overflow-hidden rounded-full"
        style={{ backgroundColor: RAMP[0] }}
        role="progressbar"
        aria-label="Completed"
        aria-valuemin={0}
        aria-valuemax={STATUS.expected}
        aria-valuenow={STATUS.finished}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct(STATUS.finished, STATUS.expected)}%`,
            backgroundColor: RAMP[4],
          }}
        />
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct(STATUS.inProgress, STATUS.expected)}%`,
            backgroundColor: BLUE,
          }}
        />
      </div>
    </section>
  );
}

// ── Your organization today ─────────────────────────────────────────────────
export function Scorecard({ onBand }: { onBand: (b: BandKey) => void }) {
  // Highest band first in the legend.
  const bandItems = [...BANDS].reverse().map((b) => ({
    label: b.name,
    count: BAND_TOTALS[bandIndex(b.key)],
    color: RAMP[bandIndex(b.key)],
  }));
  return (
    <section id="today" className={`${card} gap-7`}>
      <div className="flex flex-wrap items-start justify-between gap-8">
        <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-2">
          <h2 className={cardTitle}>Your organization today</h2>
          <p className={`${sub} max-w-[560px]`}>
            The average across nine AI-native operating principles, from the{" "}
            {SCORED} people who have finished so far.
          </p>
        </div>
        <div className="relative h-[100px] w-[200px] shrink-0">
          <ArcMeter
            score={COMPANY_SCORE}
            size={200}
            thickness={15}
            gap={4}
            corner={2}
            color="#ffd96f"
          />
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className="font-serif text-[32px] font-medium leading-none text-gray-dark">
                {COMPANY_SCORE}
              </span>
              <span className="text-[14px] text-[#767676]">/ 5</span>
            </div>
            <span className="text-[14px] leading-[1.45] text-gray-light">
              {BANDS[bandIndex(COMPANY_BAND)].name}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PRINCIPLES.map((p) => (
          <div
            key={p.name}
            className="flex flex-col gap-2 rounded-2xl bg-gray-hover p-5"
          >
            <span className={tileTitle}>{p.name}</span>
            <span className={small}>{p.question}</span>
            <div className="mt-auto flex items-baseline justify-between pt-1.5">
              <span className="text-[16px] font-semibold leading-[1.5] text-gray-dark">
                {p.score.toFixed(1)}
                <span className="text-[12px] font-normal text-[#767676]">
                  /5
                </span>
              </span>
              {p.org && (
                <span className="text-[12px] leading-[1.5] text-[#767676]">
                  Company condition
                </span>
              )}
            </div>
            <Meter score={p.score} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-y-6 border-t border-gray-stroke pt-7 lg:grid-cols-2 lg:gap-x-8">
        <Donut
          title="Where people are"
          items={bandItems}
          onPick={(i) => onBand([...BANDS].reverse()[i].key)}
        />
        <div className="border-t border-gray-stroke pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <Donut
            title="How often people use AI"
            items={FREQUENCY.map((f, i) => ({ ...f, color: RAMP[4 - i] }))}
          />
        </div>
      </div>
    </section>
  );
}

// ── Teams at a glance ───────────────────────────────────────────────────────
// Each department's people by band, as a share of the team. One blue scale;
// 60% of a team reads as full strength.
function heat(share: number) {
  const t = Math.min(1, share / 0.6);
  const from = [0xf4, 0xf8, 0xfe];
  const to = [0x80, 0xac, 0xed];
  return `rgb(${from.map((c, i) => Math.round(c + (to[i] - c) * t)).join(",")})`;
}

type SortKey = "name" | "n" | "daily" | BandKey;

export function Teams({ onDept }: { onDept: (key: string) => void }) {
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({
    key: "daily",
    desc: true,
  });
  const value = (d: Dept, key: SortKey): number | string =>
    key === "name"
      ? d.name
      : key === "n"
        ? deptN(d)
        : key === "daily"
          ? d.daily
          : d.counts[bandIndex(key)] / deptN(d);
  const rows = [...DEPTS].sort((a, b) => {
    const x = value(a, sort.key);
    const y = value(b, sort.key);
    const cmp =
      typeof x === "string" ? x.localeCompare(y as string) : x - (y as number);
    return sort.desc ? -cmp : cmp;
  });
  const Th = ({
    k,
    label,
    align = "text-center",
  }: {
    k: SortKey;
    label: string;
    align?: string;
  }) => (
    <th
      className={`px-2 py-2 font-semibold ${align}`}
      aria-sort={
        sort.key === k ? (sort.desc ? "descending" : "ascending") : "none"
      }
    >
      <button
        type="button"
        onClick={() =>
          setSort((s) => ({
            key: k,
            desc: s.key === k ? !s.desc : k !== "name",
          }))
        }
        className={`inline-flex items-center gap-1 whitespace-nowrap hover:text-gray-dark ${sort.key === k ? "text-gray-dark" : ""}`}
      >
        {label}
        <span className="text-[11px]">
          {sort.key === k ? (sort.desc ? "↓" : "↑") : ""}
        </span>
      </button>
    </th>
  );
  const cell = (n: number, total: number) =>
    n === 0 ? (
      <div className="py-1.5 text-center text-[#949494]">–</div>
    ) : (
      <div
        className="rounded-lg py-1.5 text-center tabular-nums text-gray-dark"
        style={{ backgroundColor: heat(n / total) }}
        title={`${n} of ${total}`}
      >
        {pct(n, total)}%
      </div>
    );
  return (
    <section id="teams" className={card}>
      <CardHead title="Teams at a glance">
        Each team's people by level, as a share of the team. Click a heading to
        sort, or a row to see its people.
      </CardHead>
      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-[14px] leading-[1.45]">
          <thead>
            <tr className="border-b border-gray-stroke text-[12px] text-[#767676]">
              <Th k="name" label="Department" align="text-left" />
              <Th k="n" label="People" align="text-right" />
              {BANDS.map((b) => (
                <Th key={b.key} k={b.key} label={b.name} />
              ))}
              <Th k="daily" label="Daily usage" align="text-right" />
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => (
              <tr
                key={d.key}
                onClick={() => onDept(d.key)}
                className="cursor-pointer border-b border-[#222222]/[0.06] transition-colors hover:bg-gray-hover"
                title="Show this department's people below"
              >
                <td className="px-2 py-1.5 font-medium text-gray-dark">
                  {d.name}
                </td>
                <td className="px-2 py-1.5 text-right tabular-nums text-gray-light">
                  {deptN(d)}
                </td>
                {BANDS.map((b, i) => (
                  <td key={b.key} className="w-[13%] px-1 py-1">
                    {cell(d.counts[i], deptN(d))}
                  </td>
                ))}
                <td className="px-2 py-1.5 text-right tabular-nums text-gray-dark">
                  {d.daily}%
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-gray-dark font-semibold text-gray-dark">
              <td className="px-2 py-2">All departments</td>
              <td className="px-2 py-2 text-right tabular-nums">{SCORED}</td>
              {BANDS.map((b, i) => (
                <td key={b.key} className="px-1 py-1">
                  {cell(BAND_TOTALS[i], SCORED)}
                </td>
              ))}
              <td className="px-2 py-2 text-right tabular-nums">
                {ALL_DAILY}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Depth ───────────────────────────────────────────────────────────────────
function RungLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-[1.45] text-gray-light">
      {DEPTH_LEVELS.map((l, i) => (
        <span key={l} className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-[3px]"
            style={{ backgroundColor: RAMP[i] }}
          />
          {l}
        </span>
      ))}
    </div>
  );
}

export function Depth() {
  return (
    <section id="depth" className={card}>
      <CardHead title="How deep does AI go in the work?">
        From the area-by-area question: how much is AI part of your workflow
        today?
      </CardHead>
      <Headline stat={DEPTH.deep} of={`of ${DEPTH.usingAI}`}>
        people who use AI have it carrying most or all of at least one part of
        their work
      </Headline>
      <div className={`${panel} flex flex-col gap-4`}>
        <div
          className="flex h-9 gap-0.5 overflow-hidden rounded-lg"
          aria-hidden
        >
          {DEPTH.ratings.map((r, i) => (
            <span
              key={i}
              style={{ flex: `${r} 1 0`, backgroundColor: RAMP[i] }}
            />
          ))}
        </div>
        <div className="grid grid-cols-5 gap-3">
          {DEPTH.ratings.map((r, i) => (
            <span key={i} className="flex flex-col">
              <span className="inline-flex items-center gap-1.5 text-[13px] leading-[1.45] text-gray-light">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: RAMP[i] }}
                />
                {DEPTH_LEVELS[i]}
              </span>
              <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
                {r}%
              </span>
            </span>
          ))}
        </div>
      </div>
      <span className={small}>
        {DEPTH.ratingsN} area ratings from the {DEPTH.usingAI} people who use AI
        and finished.
      </span>
    </section>
  );
}

// ── What people say ─────────────────────────────────────────────────────────
export function Say() {
  const positive = STATEMENTS.filter((s) => !s.negative);
  return (
    <section id="say" className={card}>
      <CardHead title="Do they feel set up to succeed?">
        Share who agree or strongly agree with each statement, from the {SCORED}{" "}
        who finished.
      </CardHead>
      <Headline
        stat={positive.filter((s) => s.agree >= 50).length}
        of={`of ${positive.length}`}
      >
        statements most people agree with
      </Headline>
      <div className="flex flex-col divide-y divide-[#222222]/10 overflow-hidden rounded-2xl bg-gray-hover">
        {STATEMENTS.map((s) => (
          <div key={s.text} className="flex flex-col gap-2.5 px-5 py-4">
            <div className="flex items-baseline justify-between gap-6 text-[14px] leading-[1.45] text-gray-dark">
              <span>{s.text}</span>
              <span className="shrink-0 font-semibold tabular-nums">
                {s.agree}%
              </span>
            </div>
            <Bar value={s.agree} color={s.negative ? RUST : BLUE} />
          </div>
        ))}
      </div>
      <span className={small}>
        The last line reads the other way: that share feels uncertain.
      </span>
    </section>
  );
}

// ── Area by area ────────────────────────────────────────────────────────────
export function Areas() {
  const [key, setKey] = useState(DEPTS[0].key);
  const dept = DEPTS.find((d) => d.key === key)!;
  const n = deptN(dept);
  const areas = DEPT_AREAS[key]
    .map(([name, bias]) => ({ name, counts: spread(n, bias) }))
    .sort((a, b) => b.counts[3] + b.counts[4] - (a.counts[3] + a.counts[4]));
  return (
    <section id="areas" className={card}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <CardHead title="Where AI is part of the work">
          One department at a time: each work area, by how much AI is part of
          it. Deepest first.
        </CardHead>
        <select
          aria-label="Department"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          className="rounded-lg border border-gray-stroke bg-white px-3 py-2 text-[14px] font-medium leading-[1.2] text-gray-dark"
        >
          {DEPTS.map((d) => (
            <option key={d.key} value={d.key}>
              {d.name} ({deptN(d)} people)
            </option>
          ))}
        </select>
      </div>
      <RungLegend />
      <div className="flex flex-col divide-y divide-[#222222]/10 overflow-hidden rounded-2xl bg-gray-hover">
        {areas.map((a) => (
          <div
            key={a.name}
            className="grid grid-cols-[minmax(0,1fr)_72px] items-center gap-x-4 gap-y-2 px-5 py-3 sm:grid-cols-[minmax(140px,240px)_minmax(0,1fr)_72px]"
          >
            <span className="truncate text-[14px] font-medium leading-[1.45] text-gray-dark">
              {a.name}
            </span>
            <span
              className="col-span-full row-start-2 flex h-[18px] gap-0.5 overflow-hidden rounded sm:col-span-1 sm:row-start-auto"
              role="img"
              aria-label={a.counts
                .map((c, i) => `${c} ${DEPTH_LEVELS[i]}`)
                .join(", ")}
            >
              {a.counts.map((c, i) =>
                c > 0 ? (
                  <span
                    key={i}
                    style={{ flex: `${c} 1 0`, backgroundColor: RAMP[i] }}
                    title={`${DEPTH_LEVELS[i]}: ${c} of ${n}`}
                  />
                ) : null,
              )}
            </span>
            <span className="text-right text-[14px] leading-[1.45] text-gray-light">
              {pct(a.counts[3] + a.counts[4], n)}% most+
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Compliance baseline ─────────────────────────────────────────────────────
export function Compliance() {
  const avg = Math.round(
    COMPLIANCE.reduce((a, c) => a + c.correct, 0) / COMPLIANCE.length,
  );
  return (
    <section id="compliance" className={card}>
      <CardHead title={`How well do people know ${COMPANY}'s AI policy?`}>
        Questions written from your own AI policy and asked at the end of every
        assessment. Nobody's answers show under their name.
      </CardHead>
      <Headline stat={`${avg}%`}>
        answered the policy's way, on average across {COMPLIANCE.length}{" "}
        questions
      </Headline>
      <div className="flex flex-col divide-y divide-[#222222]/10 overflow-hidden rounded-2xl bg-gray-hover">
        {COMPLIANCE.map((c) => (
          <div key={c.text} className="flex flex-col gap-2.5 px-5 py-4">
            <div className="flex items-baseline justify-between gap-6 text-[14px] leading-[1.45] text-gray-dark">
              <span className="font-medium">{c.text}</span>
              <span className="shrink-0 font-semibold tabular-nums">
                {c.correct}%
              </span>
            </div>
            <Bar value={c.correct} color={c.correct < 50 ? RUST : BLUE} />
            <span className={small}>The policy's answer: {c.answer}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Opportunity ─────────────────────────────────────────────────────────────
const STRIPES =
  "repeating-linear-gradient(135deg, rgba(34,34,34,0.12) 0 4px, transparent 4px 8px)";

export function Opportunity() {
  return (
    <section id="opportunity" className={card}>
      <CardHead title={`Where ${COMPANY} could gain more leverage`}>
        The parts of the work people's opportunities point at, with how much AI
        helps there today.
      </CardHead>
      <div className="flex flex-col divide-y divide-[#222222]/10 overflow-hidden rounded-2xl bg-gray-hover">
        {OPPORTUNITIES.map((o) => (
          <div
            key={o.area}
            className="grid grid-cols-1 items-center gap-x-6 gap-y-2 px-5 py-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]"
          >
            <span className="flex flex-col">
              <span className="text-[14px] font-semibold leading-[1.45] text-gray-dark">
                {o.area}
              </span>
              <span className={small}>
                {o.people} people · {o.depts}
              </span>
            </span>
            <span
              className="flex h-[18px] overflow-hidden rounded"
              role="img"
              aria-label={`AI helps with ${o.help}% of this today`}
            >
              <span style={{ width: `${o.help}%`, backgroundColor: BLUE }} />
              <span className="flex-1" style={{ backgroundImage: STRIPES }} />
            </span>
            <span className="flex flex-col">
              <span className="text-[12px] leading-[1.5] text-[#767676]">
                Main blocker
              </span>
              <span className="text-[14px] font-medium leading-[1.45] text-gray-dark">
                {o.blocker}
              </span>
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] leading-[1.45] text-gray-light">
        <span className="inline-flex items-center gap-2">
          <span
            className="h-3 w-4 rounded-[3px]"
            style={{ backgroundColor: BLUE }}
          />
          AI helping today
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            className="h-3 w-4 rounded-[3px]"
            style={{ backgroundImage: STRIPES }}
          />
          Room for more AI
        </span>
      </div>
    </section>
  );
}

// ── What's in the way ───────────────────────────────────────────────────────
export function Blockers() {
  return (
    <section id="blockers" className={card}>
      <CardHead title="What blocks people most?">
        The obstacles people named, most common first.
      </CardHead>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {OBSTACLES.map((o, i) => (
          <div
            key={o.label}
            className={`flex flex-col gap-1 rounded-2xl p-5 ${i === 0 ? "bg-[#fff5dc]" : "bg-gray-hover"}`}
          >
            <span className="font-serif text-[32px] font-medium leading-none text-gray-dark">
              {o.count}
            </span>
            <span className={`mt-2 ${tileTitle}`}>{o.label}</span>
            <span className={`mt-auto pt-1 ${small}`}>
              {pct(o.count, SCORED)}% of people
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Principles by department ────────────────────────────────────────────────
export function PrinciplesByDept() {
  return (
    <section id="principles" className={card}>
      <CardHead title={`Where each team is on the principles`}>
        Each department's level across the principles, with its strongest and
        lowest. Small teams move a lot with each new person.
      </CardHead>
      <div className="flex flex-col divide-y divide-[#222222]/10 overflow-hidden rounded-2xl bg-gray-hover">
        {DEPTS.map((d) => (
          <div
            key={d.key}
            className="grid grid-cols-2 items-center gap-x-4 gap-y-1 px-5 py-3 sm:grid-cols-[150px_minmax(0,1fr)_110px_minmax(0,1.5fr)]"
          >
            <span className="truncate text-[14px] font-medium leading-[1.45] text-gray-dark">
              {d.name}{" "}
              <span className="font-normal text-[#767676]">{deptN(d)}</span>
            </span>
            <Bar value={((d.avg - 1) / 4) * 100} />
            <span className="flex items-center gap-2 text-[14px] leading-[1.45] text-gray-dark">
              <BandDot band={d.band} />
              {BANDS[bandIndex(d.band)].name}
            </span>
            <span className={`truncate ${small}`}>
              Strongest: {d.strongest} · Lowest: {d.lowest}
            </span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {(
          [
            ["Hot pockets", HOT_POCKETS],
            ["Cold pockets", COLD_POCKETS],
          ] as const
        ).map(([label, rows]) => (
          <div key={label} className={`${panel} flex flex-col gap-2`}>
            <span className={tileTitle}>{label}</span>
            {rows.map(([principle, dept]) => (
              <span
                key={principle + dept}
                className="text-[14px] leading-[1.45] text-gray-light"
              >
                <span className="font-medium text-gray-dark">{principle}</span>{" "}
                · {dept}
              </span>
            ))}
          </div>
        ))}
      </div>

      {/* The written story */}
      <div className="flex flex-col gap-6 border-t border-gray-stroke pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={tileTitle}>The story</span>
          <Button
            size="sm"
            variant="outline"
            rounded="rounded-full"
            className="font-semibold"
          >
            Refresh the story
          </Button>
        </div>
        <p className="max-w-[720px] font-serif text-[24px] font-medium leading-[1.25] text-gray-dark">
          {STORY.headline}
        </p>
        <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-3 sm:gap-x-8">
          {STORY.columns.map(([label, text], i) => (
            <div
              key={label}
              className={`flex flex-col gap-1.5 ${i > 0 ? "border-t border-gray-stroke pt-6 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0" : ""}`}
            >
              <span className={tileTitle}>{label}</span>
              <span className="text-[14px] leading-[1.45] text-gray-light">
                {text}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2.5">
          <span className={tileTitle}>Three moves</span>
          <ol className="flex flex-col gap-2">
            {STORY.moves.map(([move, principle], i) => (
              <li
                key={move}
                className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[14px] leading-[1.45] text-gray-dark"
              >
                <span className="font-serif text-[16px] font-medium text-[#767676]">
                  {i + 1}
                </span>
                <span>{move}</span>
                <Tag tone="gray">{principle}</Tag>
              </li>
            ))}
          </ol>
        </div>
        <span className={small}>
          Written Dec 5 from 88 people · 7 more placed since
        </span>
      </div>
    </section>
  );
}

// ── Use cases ───────────────────────────────────────────────────────────────
export function UseCases() {
  return (
    <section id="usecases" className={card}>
      <CardHead title="What people would try first">
        Near the end, everyone pins up to three use cases written for their
        work. These are the ones picked most.
      </CardHead>
      <div className="flex flex-col divide-y divide-[#222222]/10 overflow-hidden rounded-2xl bg-gray-hover">
        {USE_CASES.map((u) => {
          const count = u.depts.reduce((a, [, n]) => a + n, 0);
          return (
            <div key={u.label} className="flex items-center gap-4 px-5 py-3.5">
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="text-[14px] font-semibold leading-[1.45] text-gray-dark">
                  {u.label}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {u.depts.map(([name, n]) => (
                    <Tag key={name} tone="gray">
                      {name} <span className="font-normal">{n}</span>
                    </Tag>
                  ))}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end">
                <span className="font-serif text-[28px] font-medium leading-none text-gray-dark">
                  {count}
                </span>
                <span className="text-[12px] leading-[1.5] text-[#767676]">
                  people
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ── Where the time goes ─────────────────────────────────────────────────────
export function TimeGoes() {
  return (
    <section id="time" className={card}>
      <CardHead title="Where the time goes">
        For the tasks that take most of people's week, what slows them down.
        Each bar is the share of people asked about that task.
      </CardHead>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {TIME_GOES.map((t) => (
          <div key={t.area} className={`${panel} flex flex-col gap-3`}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={tileTitle}>{t.area}</span>
              <span className="shrink-0 text-[12px] leading-[1.5] text-[#767676]">
                {t.asked} asked
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {t.options.map(([label, n]) => (
                <div
                  key={label}
                  className="grid grid-cols-[minmax(0,1fr)_72px_20px] items-center gap-3 text-[14px] leading-[1.45]"
                >
                  <span className="truncate text-gray-dark">{label}</span>
                  <Bar value={pct(n, t.asked)} />
                  <span className="text-right tabular-nums text-gray-light">
                    {n}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Everyone who finished ───────────────────────────────────────────────────
type Filter = { dept?: string; band?: BandKey };

function People({
  filter,
  setFilter,
}: {
  filter: Filter;
  setFilter: (f: Filter) => void;
}) {
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PEOPLE.filter(
      (p) =>
        (!filter.dept || p.dept.key === filter.dept) &&
        (!filter.band || p.band === filter.band) &&
        (!q || `${p.name} ${p.email} ${p.dept.name}`.toLowerCase().includes(q)),
    );
  }, [filter, query]);
  const shown = showAll ? rows : rows.slice(0, 10);
  const th = "px-2 py-2 text-left font-semibold";
  return (
    <section id="people" className={card}>
      <CardHead title="Everyone who finished">
        {SCORED} people have finished. Open anyone to see their level, the
        evidence behind it and what to do next.
      </CardHead>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or department"
          aria-label="Search people"
          className="min-w-[220px] flex-1 rounded-lg border border-gray-stroke bg-white px-3 py-2 text-[14px] leading-[1.2] text-gray-dark placeholder:text-[#767676] sm:max-w-[320px]"
        />
        <select
          aria-label="Department"
          value={filter.dept ?? ""}
          onChange={(e) =>
            setFilter({ ...filter, dept: e.target.value || undefined })
          }
          className="rounded-lg border border-gray-stroke bg-white px-3 py-2 text-[14px] font-medium leading-[1.2] text-gray-dark"
        >
          <option value="">All departments</option>
          {DEPTS.map((d) => (
            <option key={d.key} value={d.key}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Level"
          value={filter.band ?? ""}
          onChange={(e) =>
            setFilter({
              ...filter,
              band: (e.target.value || undefined) as BandKey | undefined,
            })
          }
          className="rounded-lg border border-gray-stroke bg-white px-3 py-2 text-[14px] font-medium leading-[1.2] text-gray-dark"
        >
          <option value="">All levels</option>
          {[...BANDS].reverse().map((b) => (
            <option key={b.key} value={b.key}>
              {b.name}
            </option>
          ))}
        </select>
        <span className={`ml-auto ${small}`}>
          {rows.length} {rows.length === 1 ? "person" : "people"}
        </span>
      </div>
      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-[14px] leading-[1.45]">
          <thead>
            <tr className="border-b border-gray-stroke text-[12px] text-[#767676]">
              <th className={th}>Name</th>
              <th className={th}>Department</th>
              <th className={th}>Level</th>
              <th className={th}>Biggest opportunity</th>
              <th className={th}>Completed</th>
              <th className="px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.email} className="border-b border-[#222222]/[0.06]">
                <td className="px-2 py-2.5">
                  <span className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-hover text-[12px] font-semibold text-gray-dark">
                      {p.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium text-gray-dark">
                        {p.name}
                      </span>
                      <span className="truncate text-[12px] leading-[1.5] text-[#767676]">
                        {p.email}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="px-2 py-2.5 text-gray-light">{p.dept.name}</td>
                <td className="px-2 py-2.5">
                  <span className="flex items-center gap-2 whitespace-nowrap text-gray-dark">
                    <BandDot band={p.band} />
                    {BANDS[bandIndex(p.band)].name}
                  </span>
                </td>
                <td className="px-2 py-2.5 text-gray-light">{p.opportunity}</td>
                <td className="whitespace-nowrap px-2 py-2.5 text-gray-light">
                  {p.completed}
                </td>
                <td className="px-2 py-2.5 text-right">
                  <Link
                    to="/assessment-plan"
                    className="text-gray-dark underline hover:text-gray-light"
                  >
                    Open
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-2 py-8 text-center text-gray-light"
                >
                  Nobody matches those filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {rows.length > 10 && (
        <div className="flex justify-center">
          <Button
            size="md"
            variant="outline"
            rounded="rounded-full"
            className="font-semibold"
            onClick={() => setShowAll((s) => !s)}
          >
            {showAll ? "Show fewer" : `Show all ${rows.length}`}
          </Button>
        </div>
      )}
    </section>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────
export default function AssessmentPlanAdmin() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get("tab")) ?? TABS[0];
  const ids = useMemo(() => navIds(tab.nav), [tab]);
  const [active, setActive] = useState(ids[0]);
  const [filter, setFilter] = useState<Filter>({});

  const goTab = (id: TabId) => {
    setParams(id === "summary" ? {} : { tab: id });
    window.scrollTo({ top: 0 });
  };

  // Scroll-spy for the sidebar, over the current tab's sections.
  useEffect(() => {
    const onScroll = () => {
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) current = id;
      }
      setActive(current);
    };
    document.addEventListener("scroll", onScroll, true);
    onScroll();
    return () => document.removeEventListener("scroll", onScroll, true);
  }, [ids]);

  // A level (Summary) or a department (Departments) clicked opens the People
  // tab, filtered to it.
  const showPeople = (f: Filter) => {
    setFilter(f);
    goTab("people");
  };

  const rowClass = (isActive: boolean) =>
    `flex w-full items-center rounded-lg px-3 py-[10px] text-left text-[15px] leading-[1.35] transition-colors ${
      isActive
        ? "bg-[#222222]/5 font-semibold text-gray-dark"
        : "font-medium text-gray-light hover:text-gray-dark"
    }`;

  return (
    <div className="min-h-screen bg-[#F9F8F3] pt-[70px]">
      <TopBar
        actions={
          <>
            <Button size="md" variant="outline" iconOnly aria-label="Settings">
              <InlineIcon svg={settingsIcon} className="h-[17px] w-[17px]" />
            </Button>
            <Button
              size="md"
              variant="outline"
              rounded="rounded-full"
              className="font-semibold"
            >
              Invite
            </Button>
          </>
        }
      >
        <Tabs tab={tab.id} onTab={goTab} className="hidden md:flex" />
      </TopBar>

      <div className="mx-auto flex max-w-[1240px] flex-col gap-8 px-4 pb-[100px] pt-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckBadge size={20} />
            <span className="text-[14px] leading-[1.45] text-gray-light">
              Admin view · {COMPANY}
            </span>
          </div>
          <span className="text-[14px] leading-[1.45] text-gray-light">
            Updated Dec 7, 2026 · fills in as people finish
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="font-serif text-[40px] font-medium leading-[1.05] tracking-[-0.01em] text-gray-dark sm:text-[56px]">
            {tab.title}
          </h1>
          <p className={sub}>{tab.sub}</p>
        </div>

        {/* On small screens the tabs don't fit in the top bar; they sit here. */}
        <Tabs tab={tab.id} onTab={goTab} className="-mx-1 flex md:hidden" />

        <div className="flex items-start gap-6">
          <div
            className={`sticky top-[94px] -m-2 hidden max-h-[calc(100vh-94px)] w-[256px] shrink-0 flex-col gap-3 overflow-y-auto p-2 ${tab.nav.length ? "md:flex" : ""}`}
          >
            {tab.nav.map((group) => (
              <nav
                key={group.name}
                aria-label={group.name}
                className="flex shrink-0 flex-col gap-1 rounded-[12px] border border-[#222222]/[0.12] bg-white p-2 shadow-[0px_4px_8px_-2px_rgba(16,24,40,0.10),0px_2px_4px_-2px_rgba(16,24,40,0.06)]"
              >
                {group.entries.map((n, i) =>
                  "label" in n ? (
                    <span
                      key={n.label}
                      className={`px-3 pb-1 text-[12px] font-semibold leading-[1.5] text-[#767676] ${i === 0 ? "pt-2" : "pt-4"}`}
                    >
                      {n.label}
                    </span>
                  ) : (
                    <Anchor
                      key={n.id}
                      to={n.id}
                      className={rowClass(active === n.id)}
                    >
                      {n.text}
                    </Anchor>
                  ),
                )}
              </nav>
            ))}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-8">
            {tab.id === "departments" && (
              <>
                <Teams onDept={(dept) => showPeople({ dept })} />
                <Areas />
                <PrinciplesByDept />
              </>
            )}
            {tab.id === "people" && (
              <People filter={filter} setFilter={setFilter} />
            )}
            {tab.id === "summary" && (
              <>
                <Completion />
                <Scorecard onBand={(band) => showPeople({ band })} />
                <Depth />
                <Say />
                <Compliance />
                <Opportunity />
                <Blockers />
                <UseCases />
                <TimeGoes />

                {/* Suggested next 90 days */}
                <div
                  id="next"
                  className="flex scroll-mt-[94px] flex-col items-center gap-8 rounded-2xl bg-[#3f7cc4] bg-cover bg-bottom px-6 py-16 sm:px-8"
                  style={{ backgroundImage: `url("${cloudBg}")` }}
                >
                  <div className="flex flex-col items-center gap-3 text-center">
                    <span className="text-[14px] font-semibold leading-[1.45] text-white">
                      Suggested next 90 days
                    </span>
                    <h2 className="max-w-[620px] font-serif text-[36px] font-medium leading-[1.1] text-white sm:text-[44px]">
                      Go deep where the gaps are, and let your power users lead.
                    </h2>
                  </div>
                  <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-3">
                    {NEXT_90.map(([title, body], i) => (
                      <div
                        key={title}
                        className="flex flex-col gap-1.5 rounded-2xl bg-white p-5"
                      >
                        <span className="font-serif text-[28px] font-medium leading-none text-gray-dark">
                          {i + 1}
                        </span>
                        <span className={`mt-2 ${tileTitle}`}>{title}</span>
                        <span className={small}>{body}</span>
                      </div>
                    ))}
                  </div>
                  <Button
                    size="lg"
                    variant="white"
                    rounded="rounded-full"
                    className={`font-semibold ${SOLID_WHITE_HOVER}`}
                  >
                    Build the rollout plan →
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
