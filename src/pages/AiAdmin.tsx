import { useMemo, useState, type ReactNode } from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Button } from "../components/Button";
import cloudBg from "../assets/img/cloud-bg.png";
import verizonLogo from "../assets/org-logos/verizon-square.jpg";
import overviewIcon from "../assets/icons/home-house.4.svg";
import assessmentsIcon from "../assets/icons/shopping-list-receipt-3.svg";
import departmentsIcon from "../assets/icons/organizations.svg";
import peopleIcon from "../assets/icons/customers.svg";
import roadmapIcon from "../assets/icons/Arrow, Location, Direction.svg";
import settingsIcon from "../assets/icons/settings.svg";
import { Tag } from "./AssessmentPlan";
import {
  NavIcon,
  ProgramAltNav,
  ProgramAltPages,
  programAltTabs,
} from "./ProgramHubAlt";
import {
  Areas,
  BANDS,
  BLUE,
  BandDot,
  Bar,
  Blockers,
  COMPANY,
  COMPLIANCE,
  CardHead,
  Completion,
  Compliance,
  DEPTS,
  Depth,
  FIRST,
  LAST,
  NEXT_90,
  OBSTACLES,
  Opportunity,
  PEOPLE,
  PrinciplesByDept,
  SCORED,
  STATUS,
  Say,
  Scorecard,
  Teams,
  TimeGoes,
  UseCases,
  bandIndex,
  card,
  deptN,
  pct,
  small,
  tileTitle,
  type BandKey,
  type Dept,
} from "./AssessmentPlanAdmin";

// AI Transformation admin — a first pass at a dedicated home for a B2B
// customer's admins: how the company is using the AI Builder Program, and
// where everyone stands on the AI assessment. Same shell as the team
// dashboard at /team (profile card + menu card in a sidebar, 1080px page), but
// only about AI: no billing, paid ads or recruiting. The assessment sections
// are the ones from /assessment-plan/admin. All numbers are sample data.
// Throwaway route: /ai-admin/:page.

// ── Shell styles (same values as TeamLayout) ────────────────────────────────
const shellCard =
  "rounded-[12px] border border-[#222222]/[0.12] bg-white shadow-[0px_4px_8px_-2px_rgba(16,24,40,0.10),0px_2px_4px_-2px_rgba(16,24,40,0.06)]";
const linkCls = ({ isActive }: { isActive: boolean }) =>
  `flex w-full items-center gap-3 rounded-lg px-3 py-[10px] text-left text-[15px] transition-colors ${
    isActive
      ? "bg-[#222222]/5 font-semibold text-gray-dark"
      : "font-medium text-gray-light hover:text-gray-dark"
  }`;
// A heading inside a card that holds several sub-sections.
const rowTitle =
  "font-serif text-[24px] font-medium leading-[1.2] text-gray-dark";
const figure = "font-serif text-[32px] font-medium leading-none text-gray-dark";
const inputCls =
  "w-full rounded-lg border border-gray-stroke bg-white px-3 py-2.5 text-[14px] leading-[1.2] text-gray-dark outline-none placeholder:text-[#767676] focus:border-gray-dark";
const selectCls =
  "rounded-lg border border-gray-stroke bg-white px-3 py-2 text-[14px] font-medium leading-[1.2] text-gray-dark";

const PAGES = [
  { id: "overview", label: "Overview", icon: overviewIcon },
  { id: "assessments", label: "Assessment", icon: assessmentsIcon },
  { id: "roadmap", label: "Roadmap", icon: roadmapIcon },
  { id: "departments", label: "Departments", icon: departmentsIcon },
  { id: "people", label: "People", icon: peopleIcon },
  { id: "settings", label: "Settings", icon: settingsIcon },
] as const;
type PageId = (typeof PAGES)[number]["id"];

// ── Sample data: everyone invited ───────────────────────────────────────────
// The 95 people who finished the assessment come from the report's sample
// data. This adds the 68 who haven't (3 in progress, 65 not started), and a
// stand-in AI Builder Program record for most of those who finished.
const DEPT_TOTAL: Record<string, number> = {
  eng: 34,
  product: 20,
  marketing: 19,
  sales: 30,
  support: 26,
  finance: 14,
  ops: 12,
  people: 8,
};
// The AI Builder Program's stages: Foundations, then the four levels.
const LEVELS = [
  {
    badge: "F",
    stage: "Foundations",
    title: "AI Builder Foundations",
    body: "The basics everything else builds on: how models work, prompting, and using AI safely on real work.",
    units: 7,
    unit: "modules",
  },
  {
    badge: "1",
    stage: "Level 1",
    title: "Use AI to 10x Your Impact",
    body: "Put AI to work on your own day-to-day tasks and ship a first set of builds.",
    units: 4,
    unit: "sessions",
  },
  {
    badge: "2",
    stage: "Level 2",
    title: "Build Complex Agentic Workflows",
    body: "Give an agent a real recurring task, then chain tools into workflows that run without you.",
    units: 4,
    unit: "sessions",
  },
  {
    badge: "3",
    stage: "Level 3",
    title: "Create Autonomous Agents",
    body: "Build subagents, give them skills, tools and context, and measure whether they get it right.",
    units: 4,
    unit: "sessions",
  },
  {
    badge: "4",
    stage: "Level 4",
    title: "Build Your Agent Workforce",
    body: "Scope an AI employee, connect agents into one pipeline, and deploy it.",
    units: 4,
    unit: "sessions",
  },
] as const;

type Program = {
  // 0 is Foundations, then Levels 1 to 4.
  level: 0 | 1 | 2 | 3 | 4;
  // Sessions (modules, in Foundations) finished in the current level.
  done: number;
  hours: number;
  builds: number;
  lastActiveDays: number;
};
type Member = {
  name: string;
  email: string;
  dept: Dept;
  status: "finished" | "in_progress" | "not_started";
  band?: BandKey;
  opportunity?: string;
  completed?: string;
  program: Program | null;
};
const MEMBERS: Member[] = (() => {
  const out: Member[] = PEOPLE.map((p, i) => {
    const b = bandIndex(p.band);
    const level = Math.min(4, Math.floor(b * 0.75) + (i % 2)) as
      0 | 1 | 2 | 3 | 4;
    return {
      ...p,
      status: "finished" as const,
      program:
        i % 4 === 3
          ? null
          : {
              level,
              done: (i * 5) % LEVELS[level].units,
              hours: 2 + ((i * 7) % 19) + b * 3,
              builds: ((i * 3) % 4) + (b > 2 ? 1 : 0),
              lastActiveDays: (i * 11) % 45,
            },
    };
  });
  let i = PEOPLE.length;
  for (const dept of DEPTS) {
    const pending = DEPT_TOTAL[dept.key] - deptN(dept);
    for (let k = 0; k < pending; k++, i++) {
      const first = FIRST[(i * 5) % FIRST.length];
      const last = LAST[(i * 3) % LAST.length];
      out.push({
        name: `${first} ${last}`,
        email: `${first}.${last}@example.com`.toLowerCase(),
        dept,
        status: i % 23 === 0 ? "in_progress" : "not_started",
        program: null,
      });
    }
  }
  return out;
})();

const ENROLLED = MEMBERS.filter((m) => m.program);
const ACTIVE = ENROLLED.filter((m) => m.program!.lastActiveDays <= 30);
const AVG_HOURS = Math.round(
  ENROLLED.reduce((t, m) => t + m.program!.hours, 0) / ENROLLED.length,
);
const BUILDS = ENROLLED.reduce((t, m) => t + m.program!.builds, 0);
const LEVEL_COUNTS = [0, 1, 2, 3, 4].map(
  (l) => ENROLLED.filter((m) => m.program!.level === l).length,
);
// Weekly active learners over the last 12 weeks, climbing to today's figure.
const WEEKLY = Array.from({ length: 12 }, (_, k) =>
  Math.round(ACTIVE.length * (0.18 + (0.82 * k) / 11) - (k % 3 === 1 ? 2 : 0)),
);

const lastActive = (d: number) =>
  d === 0 ? "Today" : d === 1 ? "Yesterday" : `${d} days ago`;

// ── Small pieces ────────────────────────────────────────────────────────────
function PageHead({
  title,
  sub,
  action,
}: {
  title: string;
  sub: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-[30px] font-medium leading-[1.1] text-gray-dark md:text-[38px]">
          {title}
        </h1>
        <p className="text-[16px] leading-[1.5] text-gray-light">{sub}</p>
      </div>
      {action}
    </div>
  );
}

function InviteButton() {
  return (
    <Button
      size="md"
      variant="dark"
      rounded="rounded-full"
      className="font-semibold"
    >
      Invite people
    </Button>
  );
}

// A section card in the same style as the assessment results: serif title,
// one line under it, the content, then optional CTAs along the bottom.
function SectionCard({
  title,
  sub,
  cta,
  children,
}: {
  title: string;
  sub: ReactNode;
  cta?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={card}>
      <CardHead title={title}>{sub}</CardHead>
      {children}
      {cta && <div className="flex flex-wrap items-center gap-3">{cta}</div>}
    </section>
  );
}

function CardCta({
  to,
  onClick,
  variant = "dark",
  children,
}: {
  to?: string;
  onClick?: () => void;
  variant?: "dark" | "outline";
  children: ReactNode;
}) {
  const button = (
    <Button
      size="md"
      variant={variant}
      rounded="rounded-full"
      className="font-semibold"
      onClick={onClick}
    >
      {children}
    </Button>
  );
  return to ? <Link to={to}>{button}</Link> : button;
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label className="relative shrink-0 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-label={label}
        className="peer sr-only"
      />
      <div className="h-5 w-9 rounded-full bg-[#d4d4d4] transition-colors peer-checked:bg-gray-dark" />
      <div className="absolute left-[2px] top-[2px] h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
    </label>
  );
}

// ── Overview ────────────────────────────────────────────────────────────────
// The whole rollout on one page: how far the company has got, where it sits,
// what the program is producing, and what needs the admin today.
function Overview() {
  const navigate = useNavigate();
  const notStarted = STATUS.expected - STATUS.finished - STATUS.inProgress;
  const weakest = [...COMPLIANCE].sort((a, b) => a.correct - b.correct)[0];
  const attention: {
    title: string;
    body: string;
    cta: string;
    to: string;
    tone: "yellow" | "red" | "blue";
    tag: string;
  }[] = [
    {
      title: `${notStarted} people haven't started the assessment`,
      body: `Due in ${STATUS.daysLeft} days. Sales and Customer Support have the most still to come.`,
      cta: "Send a reminder",
      to: "/ai-admin/people?status=not_started",
      tone: "yellow",
      tag: "Assessment",
    },
    {
      title: `Only ${weakest.correct}% know the rule on agents and customers`,
      body: `"${weakest.text}" is the policy question people miss most.`,
      cta: "See compliance",
      to: "/ai-admin/assessments",
      tone: "red",
      tag: "Policy",
    },
    {
      title: `${SCORED - ENROLLED.length} people finished but aren't in the program yet`,
      body: "They have a level and a roadmap. Give them access so they can start on it.",
      cta: "Grant access",
      to: "/ai-admin/people?program=none",
      tone: "blue",
      tag: "Program",
    },
  ];
  const weeklyMax = Math.max(...WEEKLY);

  return (
    <>
      <PageHead
        title="Overview"
        sub={`${COMPANY}'s AI transformation at a glance.`}
        action={<InviteButton />}
      />

      <Completion />
      <Scorecard onBand={(band) => navigate(`/ai-admin/people?band=${band}`)} />

      {/* Needs attention */}
      <SectionCard
        title="Needs your attention"
        sub="The three things most worth acting on this week."
      >
        <div className="flex flex-col divide-y divide-[#222222]/10 overflow-hidden rounded-2xl bg-gray-hover">
          {attention.map((a) => (
            <div
              key={a.title}
              className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4"
            >
              <div className="flex min-w-0 flex-[999_1_260px] flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <Tag tone={a.tone}>{a.tag}</Tag>
                </span>
                <span className={tileTitle}>{a.title}</span>
                <span className={small}>{a.body}</span>
              </div>
              <Link to={a.to} className="shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  rounded="rounded-full"
                  className="bg-white font-semibold"
                >
                  {a.cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>
        <span className={small}>
          Top blocker people named: {OBSTACLES[0].label.toLowerCase()} (
          {OBSTACLES[0].count} people).
        </span>
      </SectionCard>

      {/* AI Builder Program */}
      <SectionCard
        title="AI Builder Program"
        sub={`What the ${ENROLLED.length} people enrolled have been doing.`}
        cta={
          <>
            <CardCta to="/ai-admin/roadmap">See the roadmap</CardCta>
            <CardCta to="/ai-admin/people?program=enrolled" variant="outline">
              See everyone enrolled
            </CardCta>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-y-6 sm:grid-cols-4 sm:gap-x-8">
          {(
            [
              [ACTIVE.length, "Active learners this month"],
              [AVG_HOURS, "Avg. hours building"],
              [BUILDS, "Builds shared"],
              ["4.9", "Avg. program rating"],
            ] as const
          ).map(([n, label], i) => (
            <div
              key={label}
              className={`flex flex-col ${i > 0 ? "sm:border-l sm:border-gray-stroke sm:pl-8" : ""}`}
            >
              <span className={figure}>{n}</span>
              <span className="mt-3 text-[14px] leading-[1.4] text-gray-light">
                {label}
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Level progress */}
          <div className="flex flex-col gap-4 rounded-2xl bg-gray-hover p-5">
            <span className={tileTitle}>Where people are in the program</span>
            <div className="flex flex-col gap-2.5">
              {LEVEL_COUNTS.map((n, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[88px_minmax(0,1fr)_28px] items-center gap-3 text-[14px] leading-[1.45]"
                >
                  <span className="font-medium text-gray-dark">
                    {LEVELS[i].stage}
                  </span>
                  <Bar value={pct(n, Math.max(...LEVEL_COUNTS))} />
                  <span className="text-right tabular-nums text-gray-light">
                    {n}
                  </span>
                </div>
              ))}
            </div>
            <span className={small}>
              {ENROLLED.length} people enrolled, by the level they're working
              on.
            </span>
          </div>

          {/* Weekly active */}
          <div className="flex flex-col gap-4 overflow-hidden rounded-2xl bg-gray-hover p-5 pb-0">
            <span className={tileTitle}>Active learners, by week</span>
            <div className="flex h-28 items-end gap-1.5" aria-hidden>
              {WEEKLY.map((v, k) => (
                <span
                  key={k}
                  className="flex-1 rounded-t-[3px]"
                  style={{
                    height: `${(v / weeklyMax) * 100}%`,
                    backgroundColor: BLUE,
                  }}
                />
              ))}
            </div>
            <div className="-mx-5 flex justify-between border-t border-[#222222]/15 px-5 py-1.5 text-[12px] leading-[1.5] text-gray-light">
              <span>Sep</span>
              <span>Oct</span>
              <span>Nov</span>
              <span>Dec</span>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Departments, compact */}
      <SectionCard
        title="Departments"
        sub="Assessment completion, level and program activity, team by team."
        cta={<CardCta to="/ai-admin/departments">Compare departments</CardCta>}
      >
        <DeptTable />
      </SectionCard>

      {/* Suggested next 90 days */}
      <div
        className="flex flex-col items-center gap-8 rounded-2xl bg-[#3f7cc4] bg-cover bg-bottom px-6 py-14 sm:px-8"
        style={{ backgroundImage: `url("${cloudBg}")` }}
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="text-[14px] font-semibold leading-[1.45] text-white">
            Suggested next 90 days
          </span>
          <h2 className="max-w-[620px] font-serif text-[32px] font-medium leading-[1.1] text-white sm:text-[40px]">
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
      </div>
    </>
  );
}

// One row per department: assessment completion, level, and program activity.
// A row opens the People page filtered to that department.
function DeptTable() {
  const navigate = useNavigate();
  const th = "px-2 py-2 text-left font-semibold";
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-[14px] leading-[1.45]">
        <thead>
          <tr className="border-b border-gray-stroke text-[12px] text-[#767676]">
            <th className={th}>Department</th>
            <th className={`${th} w-[26%]`}>Assessment complete</th>
            <th className={th}>Level</th>
            <th className={`${th} text-right`}>In program</th>
            <th className={`${th} text-right`}>Active this month</th>
            <th className={`${th} text-right`}>Builds</th>
          </tr>
        </thead>
        <tbody>
          {DEPTS.map((d) => {
            const all = MEMBERS.filter((m) => m.dept.key === d.key);
            const enrolled = all.filter((m) => m.program);
            const active = enrolled.filter(
              (m) => m.program!.lastActiveDays <= 30,
            );
            const builds = enrolled.reduce((t, m) => t + m.program!.builds, 0);
            return (
              <tr
                key={d.key}
                onClick={() => navigate(`/ai-admin/people?dept=${d.key}`)}
                className="cursor-pointer border-b border-[#222222]/[0.06] transition-colors last:border-0 hover:bg-gray-hover"
                title="See this department's people"
              >
                <td className="px-2 py-2.5 font-medium text-gray-dark">
                  {d.name}
                </td>
                <td className="px-2 py-2.5">
                  <span className="flex items-center gap-3">
                    <span className="flex-1">
                      <Bar value={pct(deptN(d), all.length)} />
                    </span>
                    <span className="w-[52px] shrink-0 text-right tabular-nums text-gray-light">
                      {deptN(d)}/{all.length}
                    </span>
                  </span>
                </td>
                <td className="px-2 py-2.5">
                  <span className="flex items-center gap-2 whitespace-nowrap text-gray-dark">
                    <BandDot band={d.band} />
                    {BANDS[bandIndex(d.band)].name}
                  </span>
                </td>
                <td className="px-2 py-2.5 text-right tabular-nums text-gray-light">
                  {enrolled.length}
                </td>
                <td className="px-2 py-2.5 text-right tabular-nums text-gray-light">
                  {active.length}
                </td>
                <td className="px-2 py-2.5 text-right tabular-nums text-gray-light">
                  {builds}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Assessments ─────────────────────────────────────────────────────────────
// The company's assessment report, split into three views so it isn't one
// long scroll.
const VIEWS = [
  { id: "today", label: `Where ${COMPANY} is today` },
  { id: "voice", label: "The voice of the people" },
  { id: "start", label: "Where to start" },
] as const;
type ViewId = (typeof VIEWS)[number]["id"];

function Assessments() {
  const navigate = useNavigate();
  const [view, setView] = useState<ViewId>("today");
  return (
    <>
      <PageHead
        title="Assessment"
        sub="How your people use AI today, from everyone who has finished the assessment."
        action={<InviteButton />}
      />
      <div
        role="tablist"
        aria-label="Assessment views"
        className="-mx-1 flex flex-wrap gap-1"
      >
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={view === v.id}
            onClick={() => setView(v.id)}
            className={`rounded-full px-4 py-2 text-[15px] leading-[1.35] transition-colors ${
              view === v.id
                ? "bg-[#222222]/5 font-semibold text-gray-dark"
                : "font-medium text-gray-light hover:text-gray-dark"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>
      {view === "today" && (
        <>
          <Completion />
          <Scorecard
            onBand={(band) => navigate(`/ai-admin/people?band=${band}`)}
          />
          <Depth />
          <Compliance />
        </>
      )}
      {view === "voice" && (
        <>
          <Say />
          <Blockers />
          <UseCases />
          <TimeGoes />
        </>
      )}
      {view === "start" && (
        <>
          <Opportunity />
          <PrinciplesByDept />
        </>
      )}
    </>
  );
}

// ── Roadmap ─────────────────────────────────────────────────────────────────
// The AI Builder Program stage by stage: how many people are in each, and who.
const PREVIEW_ROWS = 5;

function Roadmap() {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const th = "px-2 py-2 text-left font-semibold";
  return (
    <>
      <PageHead
        title="Roadmap"
        sub={`Where ${COMPANY}'s ${ENROLLED.length} enrolled people are in the AI Builder Program.`}
      />

      {/* Progress at a glance */}
      <SectionCard
        title="Progress at a glance"
        sub="How many people are working through each stage right now."
      >
        <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
          {LEVELS.map((l, i) => (
            <div key={l.stage} className="flex flex-col">
              <span className={figure}>{LEVEL_COUNTS[i]}</span>
              <span className={`mt-3 ${tileTitle}`}>{l.stage}</span>
              <span className={`mt-1 ${small}`}>
                {pct(LEVEL_COUNTS[i], ENROLLED.length)}% of enrolled
              </span>
              <div className="mt-4">
                <Bar value={pct(LEVEL_COUNTS[i], ENROLLED.length)} />
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* One row per stage, joined by a rail */}
      <SectionCard
        title="Stage by stage"
        sub="Who is in each stage, how far through it they are, and when they were last active."
      >
        <div className="flex flex-col">
          {LEVELS.map((l, i) => {
            const people = ENROLLED.filter((m) => m.program!.level === i).sort(
              (a, b) =>
                b.program!.done - a.program!.done ||
                a.program!.lastActiveDays - b.program!.lastActiveDays,
            );
            const shown = open[i] ? people : people.slice(0, PREVIEW_ROWS);
            return (
              <div
                key={l.stage}
                className="flex gap-4 border-t border-gray-stroke py-8 last:pb-0 sm:gap-6"
              >
                <div className="flex shrink-0 flex-col items-center">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-[15px] font-semibold ${
                      people.length
                        ? "bg-[#2c42a1] text-white"
                        : "bg-gray-hover text-gray-light"
                    }`}
                  >
                    {l.badge}
                  </span>
                  {i < LEVELS.length - 1 && (
                    <span
                      className="-mb-8 mt-2 w-px flex-1 bg-gray-stroke"
                      aria-hidden
                    />
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-5">
                  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                    <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1">
                      <span className="text-[12px] font-semibold leading-[1.5] text-[#767676]">
                        {l.stage} · {l.units} {l.unit}
                      </span>
                      <h3 className={rowTitle}>{l.title}</h3>
                      <p className={small}>{l.body}</p>
                    </div>
                    <div className="flex shrink-0 flex-col sm:items-end">
                      <span className={figure}>{people.length}</span>
                      <span className={`mt-2 ${small}`}>
                        {people.length === 1 ? "person" : "people"} ·{" "}
                        {pct(people.length, ENROLLED.length)}% of enrolled
                      </span>
                    </div>
                  </div>

                  {people.length === 0 ? (
                    <p
                      className={`rounded-2xl bg-gray-hover px-5 py-4 ${small}`}
                    >
                      No one is in {l.stage} yet.
                    </p>
                  ) : (
                    <div className="-mx-2 overflow-x-auto">
                      <table className="w-full min-w-[560px] border-collapse text-[14px] leading-[1.45]">
                        <thead>
                          <tr className="border-b border-gray-stroke text-[12px] text-[#767676]">
                            <th className={th}>Name</th>
                            <th className={th}>Department</th>
                            <th className={`${th} w-[32%]`}>
                              Progress in this level
                            </th>
                            <th className={th}>Last active</th>
                          </tr>
                        </thead>
                        <tbody>
                          {shown.map((m) => (
                            <tr
                              key={m.email}
                              className="border-b border-[#222222]/[0.06] last:border-0"
                            >
                              <td className="px-2 py-2.5">
                                <span className="flex items-center gap-3">
                                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-hover text-[12px] font-semibold text-gray-dark">
                                    {m.name
                                      .split(" ")
                                      .map((w) => w[0])
                                      .join("")}
                                  </span>
                                  <span className="truncate font-medium text-gray-dark">
                                    {m.name}
                                  </span>
                                </span>
                              </td>
                              <td className="px-2 py-2.5 text-gray-light">
                                {m.dept.name}
                              </td>
                              <td className="px-2 py-2.5">
                                <span className="flex items-center gap-3">
                                  <span className="flex-1">
                                    <Bar
                                      value={pct(m.program!.done, l.units)}
                                    />
                                  </span>
                                  <span className="w-[44px] shrink-0 text-right tabular-nums text-gray-light">
                                    {m.program!.done}/{l.units}
                                  </span>
                                </span>
                              </td>
                              <td
                                className={`whitespace-nowrap px-2 py-2.5 ${
                                  m.program!.lastActiveDays > 30
                                    ? "font-medium text-[#9b2219]"
                                    : "text-gray-light"
                                }`}
                              >
                                {lastActive(m.program!.lastActiveDays)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {people.length > PREVIEW_ROWS && (
                    <div>
                      <Button
                        size="sm"
                        variant="outline"
                        rounded="rounded-full"
                        className="font-semibold"
                        onClick={() => setOpen((o) => ({ ...o, [i]: !o[i] }))}
                      >
                        {open[i]
                          ? "Show fewer"
                          : `Show all ${people.length} people`}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </>
  );
}

// ── Departments ─────────────────────────────────────────────────────────────
function Departments() {
  const navigate = useNavigate();
  return (
    <>
      <PageHead
        title="Departments"
        sub="How each team compares: in the program, by level and by work area."
      />
      <SectionCard
        title="Progress by department"
        sub="Open a row to see that department's people."
      >
        <DeptTable />
      </SectionCard>
      <Teams onDept={(dept) => navigate(`/ai-admin/people?dept=${dept}`)} />
      <Areas />
    </>
  );
}

// ── People ──────────────────────────────────────────────────────────────────
const STATUS_FILTERS = [
  { id: "", label: "Everyone" },
  { id: "finished", label: "Assessment complete" },
  { id: "in_progress", label: "In progress" },
  { id: "not_started", label: "Not started" },
] as const;

function People() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [reminded, setReminded] = useState<Set<string>>(new Set());
  const f = {
    dept: params.get("dept") ?? "",
    band: params.get("band") ?? "",
    status: params.get("status") ?? "",
    program: params.get("program") ?? "",
  };
  const set = (key: keyof typeof f, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MEMBERS.filter(
      (m) =>
        (!f.dept || m.dept.key === f.dept) &&
        (!f.band || m.band === f.band) &&
        (!f.status || m.status === f.status) &&
        (!f.program ||
          (f.program === "enrolled"
            ? !!m.program
            : m.status === "finished" && !m.program)) &&
        (!q || `${m.name} ${m.email} ${m.dept.name}`.toLowerCase().includes(q)),
    );
  }, [f.dept, f.band, f.status, f.program, query]);
  const shown = showAll ? rows : rows.slice(0, 12);
  const th = "px-2 py-2 text-left font-semibold";
  const count = (id: string) =>
    id ? MEMBERS.filter((m) => m.status === id).length : MEMBERS.length;

  return (
    <>
      <PageHead
        title="People"
        sub="Everyone you've invited, with their assessment level and program progress."
        action={<InviteButton />}
      />
      <SectionCard
        title="Everyone invited"
        sub={`All ${MEMBERS.length} people on your plan. Filter by status, department, level or program.`}
      >
        <div className="-mx-1 flex flex-wrap gap-1">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={f.status === s.id}
              onClick={() => set("status", s.id)}
              className={`rounded-full px-3.5 py-1.5 text-[14px] leading-[1.35] transition-colors ${
                f.status === s.id
                  ? "bg-[#222222]/5 font-semibold text-gray-dark"
                  : "font-medium text-gray-light hover:text-gray-dark"
              }`}
            >
              {s.label}{" "}
              <span className="font-normal text-[#767676]">{count(s.id)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or department"
            aria-label="Search people"
            className={`${inputCls} min-w-[220px] flex-1 !py-2 sm:max-w-[300px]`}
          />
          <select
            aria-label="Department"
            value={f.dept}
            onChange={(e) => set("dept", e.target.value)}
            className={selectCls}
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
            value={f.band}
            onChange={(e) => set("band", e.target.value)}
            className={selectCls}
          >
            <option value="">All levels</option>
            {[...BANDS].reverse().map((b) => (
              <option key={b.key} value={b.key}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Program"
            value={f.program}
            onChange={(e) => set("program", e.target.value)}
            className={selectCls}
          >
            <option value="">Any program status</option>
            <option value="enrolled">In the program</option>
            <option value="none">Finished, not in the program</option>
          </select>
          <span className={`ml-auto ${small}`}>
            {rows.length} {rows.length === 1 ? "person" : "people"}
          </span>
        </div>
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-[14px] leading-[1.45]">
            <thead>
              <tr className="border-b border-gray-stroke text-[12px] text-[#767676]">
                <th className={th}>Name</th>
                <th className={th}>Department</th>
                <th className={th}>Assessment</th>
                <th className={th}>AI Builder Program</th>
                <th className={th}>Last active</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {shown.map((m) => (
                <tr key={m.email} className="border-b border-[#222222]/[0.06]">
                  <td className="px-2 py-2.5">
                    <span className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-hover text-[12px] font-semibold text-gray-dark">
                        {m.name
                          .split(" ")
                          .map((w) => w[0])
                          .join("")}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium text-gray-dark">
                          {m.name}
                        </span>
                        <span className="truncate text-[12px] leading-[1.5] text-[#767676]">
                          {m.email}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-gray-light">{m.dept.name}</td>
                  <td className="px-2 py-2.5">
                    {m.band ? (
                      <span className="flex items-center gap-2 whitespace-nowrap text-gray-dark">
                        <BandDot band={m.band} />
                        {BANDS[bandIndex(m.band)].name}
                      </span>
                    ) : (
                      <span className="text-[#767676]">
                        {m.status === "in_progress"
                          ? "In progress"
                          : "Not started"}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 text-gray-light">
                    {m.program ? (
                      <span className="whitespace-nowrap">
                        <span className="font-medium text-gray-dark">
                          {LEVELS[m.program.level].stage}
                        </span>
                        {" · "}
                        {m.program.builds}{" "}
                        {m.program.builds === 1 ? "build" : "builds"}
                      </span>
                    ) : (
                      <span className="text-[#767676]">Not enrolled</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-gray-light">
                    {m.program ? lastActive(m.program.lastActiveDays) : "–"}
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    {m.status === "finished" ? (
                      <Link
                        to="/assessment-plan"
                        className="text-gray-dark underline hover:text-gray-light"
                      >
                        Open
                      </Link>
                    ) : (
                      <Button
                        size="tag"
                        variant="outline"
                        rounded="rounded-full"
                        className="font-semibold"
                        disabled={reminded.has(m.email)}
                        onClick={() =>
                          setReminded((r) => new Set([...r, m.email]))
                        }
                      >
                        {reminded.has(m.email) ? "Reminded" : "Remind"}
                      </Button>
                    )}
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
        {rows.length > 12 && (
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
      </SectionCard>
    </>
  );
}

// ── Settings ────────────────────────────────────────────────────────────────
function SettingsCard({
  title,
  sub,
  action,
  children,
}: {
  title: string;
  sub: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <SectionCard title={title} sub={sub} cta={action}>
      {children}
    </SectionCard>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12px] font-semibold leading-[1.5] text-[#767676]">
        {label}
      </span>
      {children}
    </label>
  );
}

const TOOLS = ["Claude", "ChatGPT", "Gemini", "Microsoft Copilot", "Cursor"];
const ADMINS = [
  ["Dana Whitfield", "dana.whitfield@example.com", "Owner"],
  ["Luis Ortega", "luis.ortega@example.com", "Admin"],
  ["Mei Tanaka", "mei.tanaka@example.com", "Admin"],
];
const ASSESSMENT_OPTIONS: [string, string, boolean][] = [
  [
    "Ask the policy questions",
    "Adds your own AI policy questions to the end of every assessment.",
    true,
  ],
  [
    "Require the AI usage summary",
    "People paste a summary from their AI tool so levels rest on evidence.",
    false,
  ],
  [
    "Share results with managers",
    "Managers see their own team's levels. Off means admins only.",
    false,
  ],
  [
    "Auto-enroll in the AI Builder Program",
    "Anyone who finishes gets program access at their level.",
    true,
  ],
];

function Settings() {
  const [tools, setTools] = useState<Set<string>>(
    new Set(["Claude", "ChatGPT", "Microsoft Copilot"]),
  );
  const [options, setOptions] = useState<Set<string>>(
    new Set(ASSESSMENT_OPTIONS.filter((o) => o[2]).map((o) => o[0])),
  );
  const flip = (set: Set<string>, key: string) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  };
  const row =
    "flex items-center justify-between gap-4 px-5 py-3 text-[14px] leading-[1.45]";
  const list =
    "flex flex-col divide-y divide-[#222222]/10 overflow-hidden rounded-2xl bg-gray-hover";
  return (
    <>
      <PageHead
        title="Settings"
        sub="How the assessment and the program are set up for your company."
      />

      <SettingsCard
        title="Company"
        sub="Shown to your people when they start the assessment."
        action={
          <Button
            size="md"
            variant="dark"
            rounded="rounded-full"
            className="font-semibold"
          >
            Save
          </Button>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Company name">
            <input className={inputCls} defaultValue={COMPANY} />
          </Field>
          <Field label="Website">
            <input className={inputCls} defaultValue="verizon.com" />
          </Field>
          <Field label="Headcount taking part">
            <input className={inputCls} defaultValue={MEMBERS.length} />
          </Field>
          <Field label="Assessment due date">
            <input className={inputCls} defaultValue="Dec 18, 2026" />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard
        title="Departments"
        sub="What people pick from when they start. Results roll up by these."
        action={
          <Button
            size="md"
            variant="outline"
            rounded="rounded-full"
            className="font-semibold"
          >
            Add department
          </Button>
        }
      >
        <div className={list}>
          {DEPTS.map((d) => (
            <div key={d.key} className={row}>
              <span className="font-medium text-gray-dark">{d.name}</span>
              <span className="text-gray-light">
                {DEPT_TOTAL[d.key]} people
              </span>
            </div>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard
        title="AI tools"
        sub="The tools your company provides. People are asked about these by name."
      >
        <div className={list}>
          {TOOLS.map((t) => (
            <div key={t} className={row}>
              <span className="font-medium text-gray-dark">{t}</span>
              <Toggle
                label={t}
                checked={tools.has(t)}
                onChange={() => setTools((s) => flip(s, t))}
              />
            </div>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard
        title="Assessment and program"
        sub="What people are asked, who sees the results, and what happens next."
      >
        <div className={list}>
          {ASSESSMENT_OPTIONS.map(([title, body]) => (
            <div key={title} className={row}>
              <span className="flex min-w-0 flex-col">
                <span className="font-medium text-gray-dark">{title}</span>
                <span className={small}>{body}</span>
              </span>
              <Toggle
                label={title}
                checked={options.has(title)}
                onChange={() => setOptions((s) => flip(s, title))}
              />
            </div>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard
        title="Admins"
        sub="Who can open this dashboard and see everyone's results."
        action={
          <Button
            size="md"
            variant="outline"
            rounded="rounded-full"
            className="font-semibold"
          >
            Add admin
          </Button>
        }
      >
        <div className={list}>
          {ADMINS.map(([name, email, role]) => (
            <div key={email} className={row}>
              <span className="flex min-w-0 flex-col">
                <span className="font-medium text-gray-dark">{name}</span>
                <span className="truncate text-[12px] leading-[1.5] text-[#767676]">
                  {email}
                </span>
              </span>
              <Tag tone="gray">{role}</Tag>
            </div>
          ))}
        </div>
      </SettingsCard>
    </>
  );
}

// ── Shell ───────────────────────────────────────────────────────────────────
const VIEWS_BY_PAGE: Record<PageId, () => ReactNode> = {
  overview: Overview,
  assessments: Assessments,
  roadmap: Roadmap,
  departments: Departments,
  people: People,
  settings: Settings,
};

// Admin / Team member switch above the menu. Prototype control: it swaps the
// whole dashboard between what an admin sees and what one of their people sees.
function ViewToggle({ member }: { member: boolean }) {
  const option = (to: string, label: string, on: boolean) => (
    <Link
      to={to}
      aria-current={on ? "page" : undefined}
      className={`flex-1 rounded-md px-3 py-2 text-center text-[14px] leading-[1.2] transition-colors ${
        on
          ? "bg-white font-semibold text-gray-dark shadow-sm"
          : "font-medium text-gray-light hover:text-gray-dark"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <div className="flex shrink-0 rounded-[10px] bg-[#222222]/[0.06] p-[3px]">
      {option("/ai-admin/overview", "Admin", !member)}
      {option("/ai-admin/member", "Me", member)}
    </div>
  );
}

// Where the team member's view (the AI Builder Program hub) is mounted.
const MEMBER_BASE = "/ai-admin/member";

export default function AiAdmin() {
  const page = useParams()["*"]?.split("/")[0];
  const member = page === "member";
  const tabs = member
    ? programAltTabs(MEMBER_BASE)
    : PAGES.map((p) => ({
        to: `/ai-admin/${p.id}`,
        label: p.label,
        end: false,
      }));
  const current = PAGES.find((p) => p.id === page);
  if (!current && !member) return <Navigate to="/ai-admin/overview" replace />;
  const View = current ? VIEWS_BY_PAGE[current.id] : null;

  return (
    <div className="flex min-h-[calc(100vh-61px)] bg-[#F3F1E6]/50">
      <aside className="sticky top-[61px] hidden h-[calc(100vh-61px)] w-[264px] shrink-0 flex-col gap-4 self-start overflow-y-auto px-4 pb-4 pt-5 md:flex">
        {/* Company card */}
        <div className={`${shellCard} p-5`}>
          <img
            src={verizonLogo}
            alt="Verizon"
            className="h-12 w-12 rounded-lg object-cover"
          />
          <p className="mt-3 truncate text-[18px] font-semibold text-gray-dark">
            {COMPANY}
          </p>
          <p className="mt-2.5 text-[14px] leading-none text-gray-light">
            {member ? "Team member" : "Team admin"}
          </p>
        </div>

        <ViewToggle member={member} />

        {member ? (
          <ProgramAltNav base={MEMBER_BASE} />
        ) : (
          <div className={`${shellCard} p-2`}>
            <nav className="flex flex-col gap-1">
              {PAGES.map((p) => (
                <NavLink
                  key={p.id}
                  to={`/ai-admin/${p.id}`}
                  className={linkCls}
                >
                  <NavIcon src={p.icon} />
                  <span className="min-w-0 flex-1 truncate">{p.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </aside>

      <div className="min-w-0 flex-1">
        {/* Small screens: the sidebar's toggle and menu, inline. */}
        <div className="mx-auto flex max-w-[1080px] flex-col gap-4 px-4 pt-8 sm:px-6 md:hidden">
          <ViewToggle member={member} />
          <nav className="-mx-1 flex flex-wrap gap-1">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-1.5 text-[14px] ${isActive ? "bg-[#222222]/5 font-semibold text-gray-dark" : "font-medium text-gray-light"}`
                }
              >
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
        {View ? (
          <div className="mx-auto flex max-w-[1080px] flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
            <View />
          </div>
        ) : (
          // The team member's view: the AI Builder Program hub, tab by tab.
          <Routes>
            <Route
              path="member/*"
              element={<ProgramAltPages base={MEMBER_BASE} />}
            />
          </Routes>
        )}
      </div>
    </div>
  );
}
