import { useEffect, useId, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/Button";
import { LelandMark } from "./ai-onboarding/LelandWordmark";
import cloudBg from "../assets/img/cloud-bg.png";
import planCardBg from "../assets/img/card-bg.png";
import shareIcon from "../assets/icons/share-arrow.svg?raw";
import downloadIcon from "../assets/icons/download.svg?raw";
import presentationIcon from "../assets/icons/presentation-board-text-chart-graph.svg?raw";
import writeIcon from "../assets/icons/write.svg?raw";
import cursorIcon from "../assets/icons/cursor-click-select.1.svg?raw";
import searchIcon from "../assets/icons/search.svg?raw";
import mailIcon from "../assets/icons/mail.svg?raw";
import directionIcon from "../assets/icons/Arrow, Location, Direction.svg?raw";
import metricsIcon from "../assets/icons/Business, Chart.7.svg?raw";
import usersIcon from "../assets/icons/users.svg?raw";
import verizonLogo from "../assets/org-logos/verizon.svg";
import { sectionTitle } from "./ProgramHub";

// AI assessment results — "Chandler's AI Development Plan". A straight port of
// the Claude artifact prototype (individual results page) into this project's
// styling: the AI Builder Program alt hub's beige page, floating sidebar card
// and white section cards. Copy and structure are unchanged from the artifact;
// all scores are illustrative sample data. Throwaway route: /assessment-plan.

// ── Shared styles ───────────────────────────────────────────────────────────
// Section card — same shell as the cards on /program/ai-builder-alt.
const card =
  "scroll-mt-[94px] flex flex-col gap-6 rounded-2xl border border-gray-stroke bg-white p-6 sm:p-8";
// Card section heading — the hub's sectionTitle, bumped from 28px to 32px.
const cardTitle =
  "font-serif text-[32px] font-medium leading-[1.2] text-gray-dark";
// Inner tile — same shell as the "Your level" breakdown cards.
const tile = "rounded-2xl border border-gray-stroke bg-white p-5";
const sub = "text-[16px] leading-[1.5] text-gray-light";
const eyebrow = "text-[12px] font-semibold leading-[1.5] text-[#767676]";
const small = "text-[13px] leading-[1.45] text-gray-light";
const BLUE = "#80aced";
const GREEN = "#00AF7F"; // "done" checkmarks
// White buttons that sit on a photo or coloured banner: the shared Button's
// white variant hovers to gray-hover, a 5% tint that lets the background show
// through. These hover to a flat light gray instead.
const SOLID_WHITE_HOVER = "hover:!bg-[#ececec]";

function scrollToId(id: string) {
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

// In-page anchor that smooth-scrolls instead of touching the router's URL.
function Anchor({
  to,
  className = "",
  children,
}: {
  to: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        scrollToId(to);
      }}
    >
      {children}
    </a>
  );
}

type Tone = "blue" | "yellow" | "green" | "red" | "gray" | "dark";
const TONES: Record<Tone, string> = {
  blue: "bg-[#e2ecfb] text-[#2c42a1]",
  yellow: "bg-[#fff5dc] text-[#94370c]",
  green: "bg-[#e3f6ef] text-[#1f5340]",
  red: "bg-[#fee6e3] text-[#9b2219]",
  gray: "bg-[#e5e5e5] text-gray-dark",
  dark: "bg-gray-dark text-white",
};

function Tag({
  tone = "blue",
  className = "",
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`rounded-md px-2 py-0.5 text-[12px] font-semibold leading-[1.5] ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

// Half-dial score meter: one continuous semicircular band, split into five
// segments by even, parallel-sided breaks, with a partial fill on the
// in-progress segment. The band's two outer ends are fully rounded; the
// corners at each break get the small `corner` radius. Used large and yellow
// for the overall level, small and blue for each principle.
function ArcMeter({
  score,
  size,
  thickness,
  gap,
  corner,
  color,
}: {
  score: number;
  size: number; // rendered width in px; height is half of it
  thickness: number;
  gap: number; // px width of each break, constant from inner to outer edge
  corner: number; // px radius on the corners at each break
  color: string;
}) {
  const clipId = useId();
  const segments = 5;
  const r = (size - thickness) / 2; // centerline radius
  const cx = size / 2;
  const cy = size / 2;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const span = 180 / segments;
  const capDeg = toDeg(thickness / 2 / r);
  const cornerDeg = toDeg(corner / r);
  const polar = (radius: number, angle: number) => {
    const a = (angle * Math.PI) / 180;
    return `${(cx + radius * Math.cos(a)).toFixed(2)} ${(cy - radius * Math.sin(a)).toFixed(2)}`;
  };
  // Angles run 180° (left) → 0° (right), so arcs sweep clockwise on screen.
  const arc = (radius: number, to: number, sweep = 1) =>
    `A${radius} ${radius} 0 0 ${sweep} ${polar(radius, to)}`;

  // Each segment is drawn as an inset block whose round-joined stroke grows it
  // back out to full size, which rounds its corners by `corner`.
  const ro = r + thickness / 2 - corner;
  const ri = r - thickness / 2 + corner;
  // A break's edge runs parallel to the radial line through the boundary, at a
  // fixed distance from it, so every break is the same width all the way
  // across the band. This is that edge's angular offset at a given radius.
  const edge = (radius: number) =>
    toDeg(Math.asin((gap / 2 + corner) / radius));

  const shape = (i: number, paint: string) => {
    const first = i === 0;
    const last = i === segments - 1;
    const b0 = 180 - i * span;
    const b1 = 180 - (i + 1) * span;
    const capStart = 180 - capDeg - cornerDeg;
    const capEnd = capDeg + cornerDeg;
    const so = first ? capStart : b0 - edge(ro);
    const si = first ? capStart : b0 - edge(ri);
    const eo = last ? capEnd : b1 + edge(ro);
    const ei = last ? capEnd : b1 + edge(ri);
    const block = `M${polar(ro, so)} ${arc(ro, eo)} L${polar(ri, ei)} ${arc(ri, si, 0)} Z`;
    // The band's outer ends get a full round cap: a thick round-capped stroke
    // along the centerline, tucked inside the block at its other end.
    const tuck = toDeg((gap / 2 + thickness / 2 + corner) / r);
    const cap = first
      ? `M${polar(r, 180 - capDeg)} ${arc(r, b1 + tuck)}`
      : last
        ? `M${polar(r, b0 - tuck)} ${arc(r, capDeg)}`
        : null;
    return (
      <>
        <path
          d={block}
          fill={paint}
          stroke={paint}
          strokeWidth={corner * 2}
          strokeLinejoin="round"
        />
        {cap && (
          <path
            d={cap}
            fill="none"
            stroke={paint}
            strokeWidth={thickness}
            strokeLinecap="round"
          />
        )}
      </>
    );
  };

  const pad = 1; // room for the end caps' antialiasing below the baseline
  return (
    <svg
      width={size}
      height={size / 2 + pad}
      viewBox={`0 0 ${size} ${size / 2 + pad}`}
      className="block shrink-0"
      aria-hidden
    >
      {Array.from({ length: segments }, (_, i) => {
        const halfGap = toDeg(gap / 2 / r);
        const from = 180 - i * span - (i === 0 ? 0 : halfGap);
        const to = 180 - (i + 1) * span + (i === segments - 1 ? 0 : halfGap);
        const fill = Math.max(0, Math.min(1, score - i));
        const partial = fill > 0 && fill < 1;
        return (
          <g key={i}>
            {shape(i, fill >= 1 ? color : "#e5e5e5")}
            {partial && (
              <>
                <clipPath id={`${clipId}-${i}`}>
                  <polygon
                    points={`${cx} ${cy} ${polar(size, from)} ${polar(size, from - fill * (from - to))}`}
                  />
                </clipPath>
                <g clipPath={`url(#${clipId}-${i})`}>{shape(i, color)}</g>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// Five-segment horizontal score bar with a partial fill on the in-progress
// segment — used on the scorecard tiles.
function Meter({ score }: { score: number }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, score - i));
        return (
          <span
            key={i}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e5e5e5]"
          >
            <span
              className="block h-full"
              style={{
                width: `${Math.round(fill * 100)}%`,
                backgroundColor: BLUE,
              }}
            />
          </span>
        );
      })}
    </div>
  );
}

function InfoIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.5h.01" />
    </svg>
  );
}

function CloseIcon({
  size = 16,
  stroke = "#222222",
}: {
  size?: number;
  stroke?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden>
      <path
        d="M4 4l8 8M12 4l-8 8"
        stroke={stroke}
        strokeWidth="1.8"
        fill="none"
      />
    </svg>
  );
}

// ── Co-brand top bar ────────────────────────────────────────────────────────
// Floating pill used only on this page, in place of the app's top nav: Leland
// mark × the member's organization, with Share and Download on the right.
function TopBar() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 mx-auto max-w-[1240px] px-4 pt-4 sm:px-6">
      <div className="pointer-events-auto flex h-[54px] w-full items-center justify-between gap-4 rounded-full border border-black/5 bg-white/90 pl-5 pr-1.5 shadow-[0_2px_12px_rgba(16,24,40,0.06)] backdrop-blur-md">
        <div className="flex items-center gap-3">
          <LelandMark className="h-[22px] w-[22px] text-gray-dark" />
          <span className="text-black/30">×</span>
          <img src={verizonLogo} alt="Verizon" className="h-[18px] w-auto" />
        </div>
        <div className="flex items-center gap-2">
          <Button size="md" variant="outline" iconOnly aria-label="Share">
            <InlineIcon svg={shareIcon} className="h-[17px] w-[17px]" />
          </Button>
          <Button
            size="md"
            variant="outline"
            rounded="rounded-full"
            className="font-semibold"
          >
            <InlineIcon svg={downloadIcon} className="h-4 w-4" />
            Download
          </Button>
        </div>
      </div>
    </div>
  );
}

// The "Your plan is ready" CTA card under the sidebar. Hidden for now.
const SHOW_PLAN_CARD = false;

// ── Card footer — the one CTA row every section card ends with ──────────────
// Left: the card's own action(s), when it has any. Right: always the small
// "flag this section" button.
// report-flag.svg, inlined. The source is drawn on a 24px grid with a 1.5
// stroke, so shown at 16px as an <img> the stroke shrank to 1px. Inline, the
// stroke is non-scaling: it stays exactly 1.5px on screen at any icon size, and
// follows the button's text colour.
function FlagIcon() {
  const stroke = {
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    vectorEffect: "non-scaling-stroke" as const,
  };
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="shrink-0"
    >
      <path
        d="M10 13L10.544 14.632C10.816 15.449 11.581 16 12.442 16H19C20.105 16 21 15.105 21 14V8.155C21 7.05 20.105 6.155 19 6.155H14.068"
        {...stroke}
      />
      <path
        d="M8.99995 21L3.87695 5.632C3.44595 4.337 4.40995 3 5.77495 3H12.0679C13.1729 3 14.0679 3.895 14.0679 5V11C14.0679 12.105 13.1729 13 12.0679 13H6.33295"
        {...stroke}
      />
    </svg>
  );
}

function CardCta({
  onClick,
  variant = "dark",
  children,
}: {
  onClick?: () => void;
  variant?: "dark" | "outline"; // outline = white with a hairline border
  children: ReactNode;
}) {
  return (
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
}

function CardFooter({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-[1_1_280px] flex-wrap items-center gap-3">
        {children}
      </div>
      <button
        type="button"
        className="ml-auto inline-flex shrink-0 items-center gap-1.5 text-[14px] font-medium leading-[1.2] text-gray-extra-light transition-colors hover:text-gray-light"
      >
        <FlagIcon />
        Report an issue
      </button>
    </div>
  );
}

// ── Sidebar ─────────────────────────────────────────────────────────────────
type NavEntry = { label: string } | { id: string; text: string };

// Results and the plan live on one page; the sidebar shows them as two
// separate cards, stacked.
const NAV: { name: string; entries: NavEntry[] }[] = [
  {
    name: "Your results",
    entries: [
      { label: "Your results" },
      { id: "snapshot", text: "Scorecard" },
      { id: "saw", text: "What we noticed" },
      { id: "work", text: "Your work with AI" },
      { label: "Breakdown" },
      { id: "p1", text: "Workflow integration" },
      { id: "p2", text: "Delegation depth" },
      { id: "p3", text: "Output judgement" },
      { id: "p4", text: "Opportunity awareness" },
      { id: "p5", text: "Compounding impact" },
      { id: "p6", text: "Responsible use" },
    ],
  },
  {
    name: "Your roadmap",
    entries: [
      { label: "Your roadmap" },
      { id: "focus", text: "Where to focus" },
      { id: "experiments", text: "Five things to try" },
      { id: "builds", text: "What to build" },
      { id: "learn", text: "What to learn" },
    ],
  },
];

const NAV_IDS = NAV.flatMap((g) =>
  g.entries.flatMap((n) => ("id" in n ? [n.id] : [])),
);

// ── Principle dot icons ─────────────────────────────────────────────────────
// One glyph per principle, in the Leland AI dot motif (see the chat-interface
// guidelines' Orb archetypes): a handful of same-size dots hand-placed on a
// 5×5 grid (0–4 on each axis). Every glyph uses the same 1.33 pitch between
// neighbouring dots (half-steps at 0.67 / 2 / 3.33), so they share one density.
// Single colour: every dot is gray-dark ink.
type Dot = [number, number];
const PRINCIPLE_GLYPHS: Record<string, Dot[]> = {
  // Workflow integration — a tightly knit mesh: AI woven through every part
  // of the work rather than sitting beside it.
  p1: [
    [0.67, 0.67],
    [2, 0.67],
    [3.33, 0.67],
    [0, 2],
    [1.33, 2],
    [2.67, 2],
    [4, 2],
    [0.67, 3.33],
    [2, 3.33],
    [3.33, 3.33],
  ],
  // Delegation depth — one point fanning out into work that runs on its own.
  p2: [
    [0, 2],
    [1.33, 2],
    [2.67, 0.67],
    [2.67, 2],
    [2.67, 3.33],
    [4, 0],
    [4, 1.33],
    [4, 2.67],
    [4, 4],
  ],
  // Output judgement — a pyramid: a broad base of output narrowed up to the
  // one thing that passes review.
  p3: [
    [2, 0.67],
    [0.67, 2],
    [2, 2],
    [3.33, 2],
    [0, 3.33],
    [1.33, 3.33],
    [2.67, 3.33],
    [4, 3.33],
  ],
  // Opportunity awareness — an open ring: looking all the way around for
  // what AI could take on next.
  p4: [
    [2, 0.25],
    [3.24, 0.76],
    [3.75, 2],
    [3.24, 3.24],
    [2, 3.75],
    [0.76, 3.24],
    [0.25, 2],
    [0.76, 0.76],
  ],
  // Compounding impact — each step doubles the last: 1, 2, 4.
  p5: [
    [0.67, 4],
    [2, 4],
    [2, 2.67],
    [3.33, 4],
    [3.33, 2.67],
    [3.33, 1.33],
    [3.33, 0],
  ],
  // Responsible use — a shield: flat top, straight sides, tapering to a point.
  p6: [
    [0, 0],
    [1.33, 0],
    [2.67, 0],
    [4, 0],
    [0, 1.33],
    [4, 1.33],
    [0.67, 2.67],
    [3.33, 2.67],
    [2, 4],
  ],
};

function PrincipleIcon({ id, size = 32 }: { id: string; size?: number }) {
  const glyph = PRINCIPLE_GLYPHS[id];
  if (!glyph) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="-0.5 -0.5 5 5"
      className="block shrink-0 text-gray-dark"
      aria-hidden
    >
      {glyph.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={0.3} fill="currentColor" />
      ))}
    </svg>
  );
}

// ── Scorecard ───────────────────────────────────────────────────────────────
type Principle = {
  id: string;
  n: string;
  title: string;
  question: string;
  score: number;
  level: string;
  weight: string;
  why: string[];
  suggestions: string[];
  planTo: string;
};

const PRINCIPLES: Principle[] = [
  {
    id: "p1",
    n: "01",
    title: "Workflow integration",
    question: "Is AI doing real work across the core parts of my job?",
    score: 4.1,
    level: "Level 4 · A regular part of most core work",
    weight: "25% of overall",
    why: [
      "AI is your first move on new work, and prototyping has been redesigned around it.",
      "Specs, comms, strategy and interviews use it regularly; analytics is light and people work is untouched.",
      "A 5 means every core area is rebuilt around AI, not just assisted by it.",
    ],
    suggestions: [
      "Redesign one more area end to end. Interviews → spec is the candidate.",
      "Bring AI into your weekly metrics review.",
      "Try it once on 1:1 prep.",
    ],
    planTo: "focus",
  },
  {
    id: "p2",
    n: "02",
    title: "Delegation depth",
    question:
      "How deep does my use of AI go, from one-off questions to recurring work it runs for me?",
    score: 4.4,
    level: "Level 4 · Systems that run with little input",
    weight: "25% of overall",
    why: [
      "Seven reusable systems built, five still running, with saved context you actually maintain.",
      "A third of your AI time is automation or delegation, which is rare.",
      "A 5 hands whole outcomes to agents you oversee. Today yours assist, and two went quiet without a retire call.",
    ],
    suggestions: [
      "Hand one recurring deliverable fully to an agent. The monthly product update is a candidate.",
      "Decide on the two quiet systems: fix or retire.",
    ],
    planTo: "builds",
  },
  {
    id: "p3",
    n: "03",
    title: "Output judgement",
    question:
      "Am I good at judging the quality of what AI gives me, and do I take full ownership of its output?",
    score: 3.1,
    level: "Level 3 · Reviews sometimes, inconsistently",
    weight: "15% of overall",
    why: [
      "Your briefs are among the clearest we've seen: goal, audience, examples.",
      "You redirect mid-task often, and you caught a wrong assumption in a draft spec last month.",
      "Review is instinct, not habit. Drafts to John or customers often ship on a first pass, and your systems have no review step.",
    ],
    suggestions: [
      "A 3-item checklist on PRDs and the monthly update.",
      "Spot-check one automated output a week.",
      "Choose model and effort on purpose for high-stakes tasks.",
    ],
    planTo: "experiments",
  },
  {
    id: "p4",
    n: "04",
    title: "Opportunity awareness",
    question:
      "Am I identifying what AI should take off my plate and knowing when to turn to it?",
    score: 3.7,
    level: "Level 4 · Actively looking, within your lane",
    weight: "15% of overall",
    why: [
      "You experiment constantly and retry when something fails.",
      "You've spotted uses for other teams (expert verification, community comms) and acted on them.",
      "Nearly all new uses sit inside product work. People, metrics and hiring haven't moved in 90 days.",
    ],
    suggestions: [
      "One deliberate try per month on an untouched area.",
      'Keep a running "could AI do this?" list for a week.',
    ],
    planTo: "experiments",
  },
  {
    id: "p5",
    n: "05",
    title: "Compounding impact",
    question:
      "Is AI freeing me to do my highest-value work and expanding what I can accomplish?",
    score: 3.4,
    level: "Level 3 · Clear wins, unclear reinvestment",
    weight: "12% of overall",
    why: [
      "You're doing work that used to take other people. The prototypes alone are a step change for the pods.",
      "We can't see where the freed time went. Status updates and ops still take the hours you said you wanted back.",
      "A 4 shows the workload visibly shifting toward the work you named as highest value.",
    ],
    suggestions: [
      "Name what you'll stop doing as each system lands.",
      "Track one number per win, even rough.",
    ],
    planTo: "experiments",
  },
  {
    id: "p6",
    n: "06",
    title: "Responsible use",
    question:
      "Do I use AI safely and within my company's policies, and feel confident doing it?",
    score: 2.6,
    level: "Level 2–3 · Aware, not yet deliberate",
    weight: "8% of overall",
    why: [
      "You use a work account and know the policy.",
      "Customer interview details go in unstripped.",
      "A couple of agents can change things with no review. At a 4, safe is the default.",
    ],
    suggestions: [
      "Anonymize transcripts before they go in. Build it into the intake skill.",
      "Require approval on any agent that writes to Slack or Notion.",
    ],
    planTo: "experiments",
  },
];

// Yellow half-dial behind the overall score.
function LevelDial() {
  return (
    <div className="relative h-[100px] w-[200px]">
      <ArcMeter
        score={3.76}
        size={200}
        thickness={15}
        gap={4}
        corner={2}
        color="#ffd96f"
      />
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
        <div className="flex items-baseline gap-1">
          <span className="font-serif text-[32px] font-medium leading-none text-gray-dark">
            3.8
          </span>
          <span className="text-[14px] text-[#767676]">/ 5</span>
        </div>
        <span className="text-[14px] leading-[1.45] text-gray-light">
          Builder
        </span>
      </div>
    </div>
  );
}

// One principle at a glance: icon, name, question, score and bar. Used in the
// scorecard grid and again under "Where to focus first" in the plan.
function ScoreTile({ p }: { p: Principle }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-gray-hover p-5">
      <div className="pb-2">
        <PrincipleIcon id={p.id} size={28} />
      </div>
      <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
        {p.title}
      </span>
      <span className={small}>{p.question}</span>
      <div className="mt-auto flex items-baseline justify-between pt-1.5">
        <span className="text-[16px] font-semibold leading-[1.5] text-gray-dark">
          {p.score}
          <span className="text-[12px] font-normal text-[#767676]">/5</span>
        </span>
        <Anchor
          to={p.id}
          className="text-[12px] leading-[1.5] text-gray-dark underline hover:text-gray-light"
        >
          Why this score
        </Anchor>
      </div>
      <Meter score={p.score} />
    </div>
  );
}

// The "You're in the top 25% of product people." banner is hidden for now;
// flip this to bring it back.
const SHOW_QUARTILE_BANNER = false;

function Scorecard({ onOpenScoring }: { onOpenScoring: () => void }) {
  return (
    <section id="snapshot" className={`${card} gap-7`}>
      <div className="flex flex-wrap items-start justify-between gap-8">
        <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-2">
          <h2 className={cardTitle}>Your Scorecard</h2>
          <p className={`${sub} max-w-[560px]`}>
            How you work with AI today: where you're strongest, and where your
            next step is.{" "}
            <button
              type="button"
              onClick={onOpenScoring}
              className="text-gray-dark underline decoration-dotted decoration-[1.5px] underline-offset-[3px] hover:text-gray-light"
            >
              How your score is built
            </button>
          </p>
        </div>
        <div className="flex flex-[0_1_240px] flex-col items-end gap-2">
          <LevelDial />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PRINCIPLES.map((p) => (
          <ScoreTile key={p.id} p={p} />
        ))}

        {SHOW_QUARTILE_BANNER && (
          <div className="col-span-full flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-gray-hover p-6">
            <div className="flex min-w-0 flex-[999_1_400px] flex-col gap-2">
              <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
                You're in the top 25% of product people.
              </span>
              <span className={`${small} max-w-[560px]`}>
                Most product people we've assessed land between 2.4 and 3.4. You
                sit about 0.3 above the top-quartile line, so a rerun wouldn't
                move you out of it. Two of your six principles are below 3.5 and
                that's where the room is.
              </span>
            </div>
            <div className="flex flex-[0_1_300px] flex-col gap-1.5">
              <div className="relative pt-6">
                <div className="absolute left-[79%] top-0 flex -translate-x-1/2 flex-col items-center gap-0.5">
                  <span className="whitespace-nowrap rounded-md bg-gray-dark px-2 text-[12px] font-semibold leading-[1.5] text-white">
                    You
                  </span>
                  <span className="h-1 w-0.5 bg-gray-dark" />
                </div>
                <div className="flex gap-[3px]">
                  <div className="h-2 flex-1 rounded-l-full bg-gray-hover" />
                  <div className="h-2 flex-1 bg-gray-hover" />
                  <div className="h-2 flex-1 bg-gray-hover" />
                  <div
                    className="h-2 flex-1 rounded-r-full"
                    style={{ backgroundColor: BLUE }}
                  />
                </div>
              </div>
              <div className="flex justify-between text-[12px] leading-[1.5] text-gray-light">
                <span>Starting</span>
                <span>Top quartile · 3.5+</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ── What we noticed ─────────────────────────────────────────────────────────
// Headline stats: one row of three plain columns split by hairlines — a big
// number, what it counts, and one line of context. No tiles, no charts.
const NOTICED = [
  {
    stat: "7",
    title: "Systems you've built",
    body: "Agents, skills and scheduled tasks. Five still run.",
  },
  {
    stat: "7 of 8",
    title: "Core areas touched by AI",
    body: "Only hiring and people work happen without it.",
  },
  {
    stat: "+9",
    title: "New kinds of tasks in 90 days",
    body: "From meeting prep to building this assessment's scoring tool.",
  },
];

// GitHub-style contribution grid: one column per week (Sun → Sat), one cell per
// day, shaded by how many AI sessions happened that day. Sample data, generated
// deterministically so it doesn't reshuffle between renders.
const USAGE_WEEKS = 39; // last 9 months
const USAGE_END = Date.UTC(2026, 11, 3); // assessment completed Dec 3, 2026
const DAY_MS = 86400000;
const USAGE_COLORS = [
  "rgba(34,34,34,0.06)",
  "#d2e0f8",
  "#80aced",
  "#4a6fcf",
  "#2c42a1",
];
const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

type UsageDay = { week: number; day: number; date: Date; count: number };

function usageLevel(count: number) {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  if (count <= 7) return 3;
  return 4;
}

const USAGE_DAYS: UsageDay[] = (() => {
  // Deterministic 0..1 noise per day index.
  const rand = (n: number) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const endDay = new Date(USAGE_END).getUTCDay();
  const start = USAGE_END - endDay * DAY_MS - (USAGE_WEEKS - 1) * 7 * DAY_MS;
  const days: UsageDay[] = [];
  for (let week = 0; week < USAGE_WEEKS; week++) {
    for (let day = 0; day < 7; day++) {
      const time = start + (week * 7 + day) * DAY_MS;
      if (time > USAGE_END) continue;
      const i = week * 7 + day;
      const weekend = day === 0 || day === 6;
      // Usage builds through the year; weekends are mostly quiet, and the
      // occasional weekday is skipped entirely.
      const ramp = 0.35 + 0.65 * (week / (USAGE_WEEKS - 1));
      const r = rand(i);
      let count = 0;
      if (weekend) {
        if (r > 0.9) count = 1 + Math.floor(rand(i + 0.5) * 2);
      } else if (r > 0.14) {
        count = Math.round(rand(i + 0.5) * 10 * ramp);
      }
      days.push({ week, day, date: new Date(time), count });
    }
  }
  return days;
})();

// Label a month over the first week column that contains one of its days 1–7.
const USAGE_MONTHS: { week: number; label: string }[] = (() => {
  const seen = new Set<string>();
  const out: { week: number; label: string }[] = [];
  for (const d of USAGE_DAYS) {
    const key = `${d.date.getUTCFullYear()}-${d.date.getUTCMonth()}`;
    if (d.date.getUTCDate() <= 7 && !seen.has(key)) {
      seen.add(key);
      if (d.week <= USAGE_WEEKS - 3)
        out.push({ week: d.week, label: MONTH_NAMES[d.date.getUTCMonth()] });
    }
  }
  return out;
})();

const USAGE_TOTAL = USAGE_DAYS.reduce((sum, d) => sum + d.count, 0);

function UsageGrid() {
  const label = "text-[12px] leading-none text-[#767676]";
  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto">
        <div
          className="grid min-w-[560px] items-center gap-1"
          style={{
            gridTemplateColumns: `auto repeat(${USAGE_WEEKS}, minmax(0, 1fr))`,
          }}
        >
          {USAGE_MONTHS.map((m) => (
            <span
              key={`${m.label}-${m.week}`}
              className={`${label} whitespace-nowrap pb-1.5`}
              style={{ gridRow: 1, gridColumn: `${m.week + 2} / span 3` }}
            >
              {m.label}
            </span>
          ))}
          {["Mon", "Wed", "Fri"].map((d, i) => (
            <span
              key={d}
              className={`${label} pr-2`}
              style={{ gridRow: i * 2 + 3, gridColumn: 1 }}
            >
              {d}
            </span>
          ))}
          {USAGE_DAYS.map((d) => (
            <span
              key={`${d.week}-${d.day}`}
              title={`${d.count} ${d.count === 1 ? "session" : "sessions"} on ${MONTH_NAMES[d.date.getUTCMonth()]} ${d.date.getUTCDate()}`}
              className="aspect-square rounded-[4px]"
              style={{
                gridRow: d.day + 2,
                gridColumn: d.week + 2,
                backgroundColor: USAGE_COLORS[usageLevel(d.count)],
              }}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className={small}>
          {USAGE_TOTAL.toLocaleString("en-US")} AI sessions in the last 9 months
        </span>
        <div className="flex items-center gap-[3px]">
          <span className={`${label} pr-1.5`}>Less</span>
          {USAGE_COLORS.map((c) => (
            <span
              key={c}
              className="h-3 w-3 rounded-[3px]"
              style={{ backgroundColor: c }}
            />
          ))}
          <span className={`${label} pl-1.5`}>More</span>
        </div>
      </div>
    </div>
  );
}

function Noticed() {
  return (
    <section id="saw" className={card}>
      <div className="flex flex-col gap-2">
        <h2 className={cardTitle}>A few things we noticed</h2>
        <p className={sub}>
          Before the scores, the picture. These are the moments that shaped the
          read.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-3 sm:gap-x-8">
        {NOTICED.map((n, i) => (
          <div
            key={n.title}
            className={`flex flex-col ${
              i > 0
                ? "border-t border-gray-stroke pt-6 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0"
                : ""
            }`}
          >
            <span className="font-serif text-[44px] font-medium leading-none text-gray-dark">
              {n.stat}
            </span>
            <span className="mt-3 text-[15px] font-semibold leading-[1.35] text-gray-dark">
              {n.title}
            </span>
            <span className={`mt-1 ${small}`}>{n.body}</span>
          </div>
        ))}
      </div>
      <UsageGrid />
      <CardFooter />
    </section>
  );
}

// ── Your work map ───────────────────────────────────────────────────────────
// A 2×2 of the person's recurring work: AI use today (x) against how much AI
// could change the outcome (y). The top-left quadrant — low use, high impact —
// is where the opportunities are, so it gets the tag and the blue pills.
type PillKind = "neutral" | "opportunity";
const PILL: Record<PillKind, string> = {
  neutral: "border border-gray-stroke bg-white text-gray-dark",
  opportunity: "bg-[#e2ecfb] text-[#2c42a1]",
};

const WORK_ITEMS: {
  text: string;
  left: string;
  top: string;
  kind: PillKind;
}[] = [
  {
    text: "Prototyping and building",
    left: "82%",
    top: "24%",
    kind: "neutral",
  },
  { text: "PRDs and specs", left: "62%", top: "34%", kind: "neutral" },
  {
    text: "Prioritization and roadmap",
    left: "19%",
    top: "30%",
    kind: "opportunity",
  },
  {
    text: "Data analysis and metrics",
    left: "33%",
    top: "42%",
    kind: "opportunity",
  },
  {
    text: "Customer interview follow-up",
    left: "26%",
    top: "62%",
    kind: "neutral",
  },
  { text: "Email and messages", left: "18%", top: "84%", kind: "neutral" },
  { text: "Status updates", left: "72%", top: "70%", kind: "neutral" },
];

const AXIS_COLOR = "#a3a3a3";

// Arrowhead for the end of an axis; `rotate` points it (0 = up).
function AxisArrow({
  className,
  rotate,
}: {
  className: string;
  rotate: number;
}) {
  return (
    <svg
      width="11"
      height="7"
      viewBox="0 0 11 7"
      fill="none"
      aria-hidden
      className={`absolute ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      <path
        d="M1 6l4.5-4.5L10 6"
        stroke={AXIS_COLOR}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WorkMap() {
  const axis = "absolute text-[12px] font-medium leading-[1.5] text-[#767676]";
  return (
    <section id="work" className={card}>
      <div className="flex flex-col gap-2">
        <h2 className={cardTitle}>Your work, and where AI shows up</h2>
        <p className={sub}>
          The recurring work in your role, plotted by how much you use AI today
          against how much we think AI could change the outcome.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="relative h-[420px]">
          {/* Dot grid — fades out toward the edges */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(34,34,34,0.16) 1px, transparent 1.5px)",
              backgroundSize: "20px 20px",
              backgroundPosition: "center",
              maskImage:
                "radial-gradient(ellipse at center, black 55%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse at center, black 55%, transparent 100%)",
            }}
          />
          {/* Opportunity quadrant label */}
          <span className="absolute left-0 top-0 rounded-md bg-[#2c42a1] px-2 py-0.5 text-[12px] font-semibold leading-[1.5] text-white">
            Your biggest opportunities
          </span>

          {/* Axes, with an arrow at each end */}
          <div
            className="absolute bottom-0 left-1/2 top-0 w-[1.5px] -translate-x-1/2"
            style={{ backgroundColor: AXIS_COLOR }}
          />
          <div
            className="absolute left-0 right-0 top-1/2 h-[1.5px] -translate-y-1/2"
            style={{ backgroundColor: AXIS_COLOR }}
          />
          <AxisArrow className="left-1/2 top-0 -ml-[5.5px] -mt-px" rotate={0} />
          <AxisArrow
            className="bottom-0 left-1/2 -mb-px -ml-[5.5px]"
            rotate={180}
          />
          <AxisArrow
            className="left-0 top-1/2 -ml-[3px] -mt-[3.5px]"
            rotate={-90}
          />
          <AxisArrow
            className="right-0 top-1/2 -mr-[3px] -mt-[3.5px]"
            rotate={90}
          />

          <span className={`${axis} left-[calc(50%+12px)] top-0`}>
            High impact
          </span>
          <span className={`${axis} bottom-0 left-[calc(50%+12px)]`}>
            Low impact
          </span>
          <span className={`${axis} left-0 top-[calc(50%+8px)]`}>
            Low AI use
          </span>
          <span className={`${axis} right-0 top-[calc(50%+8px)]`}>
            High AI use
          </span>

          {WORK_ITEMS.map((w) => (
            <span
              key={w.text}
              className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold leading-[1.45] ${PILL[w.kind]}`}
              style={{ left: w.left, top: w.top }}
            >
              {w.text}
            </span>
          ))}
        </div>

        <div className="flex flex-col gap-1.5 rounded-2xl bg-gray-hover p-6">
          <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
            You spend a lot of time on prioritization and roadmap work, but your
            AI use there is low.
          </span>
          <span className={small}>
            That's probably your biggest opportunity. Data analysis is the
            second one. Both show up in your plan below.
          </span>
        </div>
      </div>
      <CardFooter>
        <span className="max-w-[620px] text-[12px] leading-[1.5] text-[#767676]">
          Impact is our read of where AI could change the outcome in your role,
          not how much time you spend. Pure-human work isn't plotted: the
          customer call itself stays off the map, the follow-up after it goes
          on.
        </span>
      </CardFooter>
    </section>
  );
}

// ── Principle cards — same shell, a different visual each ───────────────────
const tileTitle = "text-[15px] font-semibold leading-[1.35] text-gray-dark";
// The bespoke section on each principle card: a flat gray-hover panel.
const panel = "rounded-2xl bg-gray-hover p-5";

// Project icon, inlined from its SVG source so the stroke can be non-scaling:
// the icons are drawn on a 24px grid with a 1.5 stroke, and this keeps that
// stroke at exactly 1.5px on screen at any size, in the current text colour.
function InlineIcon({
  svg,
  className = "h-[22px] w-[22px]",
}: {
  svg: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 [&_[stroke]]:[stroke-width:1.5px] [&_[stroke]]:stroke-current [&_*]:[vector-effect:non-scaling-stroke] [&_svg]:h-full [&_svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

// How much of each core area AI shows up in: 1–5 filled dots.
const DEPTH_LEVELS = ["None", "A little", "Some", "Most", "All of it"];
// Dot colour by level: red for A little, yellow for Some, green for Most /
// All of it. None fills no dots at all (so its entry here is unused).
const DEPTH_DOT = ["#d6392c", "#d6392c", "#e0a100", GREEN, GREEN];
const CORE_AREAS: { text: string; icon: string; depth: number }[] = [
  { text: "Roadmap and prioritization", icon: directionIcon, depth: 2 },
  { text: "Stakeholder management", icon: usersIcon, depth: 1 },
  { text: "Prototyping", icon: cursorIcon, depth: 4 },
  { text: "User research", icon: searchIcon, depth: 2 },
  { text: "Writing and editing documents", icon: writeIcon, depth: 3 },
  { text: "Email and messages", icon: mailIcon, depth: 1 },
  { text: "Data and analysis", icon: metricsIcon, depth: 0 },
  { text: "Creating presentations", icon: presentationIcon, depth: 4 },
];

// Same list styling as Responsible use: one gray-hover panel of full-width
// rows split by hairlines, name on the left and status on the right.
function DepthVisual() {
  return (
    <div className="flex flex-col divide-y divide-[#222222]/10 overflow-hidden rounded-2xl bg-gray-hover">
      {/* Deepest first; ties keep their original order. */}
      {[...CORE_AREAS]
        .sort((x, y) => y.depth - x.depth)
        .map((a) => (
          <div key={a.text} className="flex items-center gap-3 px-5 py-3">
            <span className="flex min-w-0 flex-1 items-center gap-2.5 text-[14px] font-medium leading-[1.45] text-gray-dark">
              <InlineIcon svg={a.icon} className="h-5 w-5" />
              <span className="truncate">{a.text}</span>
            </span>
            <div
              className="flex shrink-0 gap-1"
              role="img"
              aria-label={`${a.depth ? a.depth + 1 : 0} of 5`}
            >
              {[0, 1, 2, 3, 4].map((n) => (
                <span
                  key={n}
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor:
                      a.depth > 0 && n <= a.depth
                        ? DEPTH_DOT[a.depth]
                        : "rgba(34,34,34,0.1)",
                  }}
                />
              ))}
            </div>
            <span className="w-[64px] shrink-0 text-right text-[14px] leading-[1.45] text-gray-light">
              {DEPTH_LEVELS[a.depth]}
            </span>
          </div>
        ))}
    </div>
  );
}

const RUNGS: [string, number][] = [
  ["Agent delegation", 12],
  ["Workflow automation", 20],
  ["Artifact creation", 36],
  ["Thought partner", 24],
  ["Simple search", 8],
];

const SYSTEMS: [string, string, Tone][] = [
  ["Chief of Staff agent", "Running", "green"],
  ["Voice-to-PRD intake", "Running", "green"],
  ["Weekly product sync prep", "Running", "green"],
  ["Interview summary skill", "Not sure", "yellow"],
  ["Podcast prep agent", "Retired", "gray"],
];

function DelegationVisual() {
  return (
    <div className="flex flex-wrap items-stretch gap-4">
      <div
        className={`${panel} flex min-w-0 flex-[999_1_400px] flex-col gap-2.5`}
      >
        <span className={tileTitle}>Where your AI time goes, by rung</span>
        {RUNGS.map(([label, pct]) => (
          <div key={label} className="flex items-center gap-3">
            <span className="w-[150px] text-[13px] leading-[1.45] text-gray-dark">
              {label}
            </span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#e5e5e5]">
              <div
                className="h-full rounded-full"
                style={{ width: `${pct}%`, backgroundColor: BLUE }}
              />
            </div>
            <span className="w-[34px] text-right text-[12px] font-semibold leading-[1.5] text-gray-dark">
              {pct}%
            </span>
          </div>
        ))}
        <span className="text-[12px] leading-[1.5] text-[#767676]">
          Typical for your role: 60% in the bottom two rungs. You're inverted,
          in a good way.
        </span>
      </div>
      <div
        className={`${panel} flex max-w-[340px] flex-[1_1_260px] flex-col gap-2`}
      >
        <span className={tileTitle}>Systems you've built</span>
        {SYSTEMS.map(([name, status, tone]) => (
          <div
            key={name}
            className="flex justify-between gap-2 text-[13px] leading-[1.45] text-gray-dark"
          >
            <span>{name}</span>
            <Tag tone={tone} className="!px-1.5 !py-0">
              {status}
            </Tag>
          </div>
        ))}
        <span className="text-[12px] leading-[1.5] text-[#767676]">
          +2 more
        </span>
      </div>
    </div>
  );
}

const BRIEF: [string, boolean][] = [
  ["Goal and audience stated", true],
  ["Context and examples attached", true],
  ["Says what good looks like", true],
  ["Says what not to do", false],
];

const REVIEW: [string, boolean][] = [
  ["Pushes back and redirects mid-task", true],
  ["Checks facts and sources before sharing", false],
  ["Review checklist for high-stakes work", false],
  ["Picks model or effort on purpose", false],
];

// "Done" mark: check.svg's glyph (inlined, so it can be white with a
// non-scaling 1.5px stroke) on a green disc.
function CheckBadge({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="shrink-0"
    >
      <circle cx="12" cy="12" r="12" fill={GREEN} />
      <path
        d="M21 6L8.625 18L3 12.5455"
        transform="translate(12 12) scale(0.55) translate(-12 -12)"
        stroke="#ffffff"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function CheckRow({ text, done }: { text: string; done: boolean }) {
  return (
    <div
      className={`flex items-center gap-2.5 text-[14px] leading-[1.45] ${done ? "font-medium text-gray-dark" : "text-gray-extra-light"}`}
    >
      {done ? (
        <CheckBadge />
      ) : (
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          aria-hidden
          className="shrink-0"
        >
          <circle
            cx="9"
            cy="9"
            r="7.5"
            fill="none"
            stroke="#949494"
            strokeWidth="1.25"
            // 10 even dashes around the ring (1 unit is about 1px).
            pathLength={48}
            strokeDasharray="2.3 2.5"
          />
        </svg>
      )}
      <span>{text}</span>
    </div>
  );
}

function JudgementVisual() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className={`${panel} flex flex-col gap-2`}>
        <span className={tileTitle}>How you brief</span>
        {BRIEF.map(([text, done]) => (
          <CheckRow key={text} text={text} done={done} />
        ))}
      </div>
      <div className={`${panel} flex flex-col gap-2`}>
        <span className={tileTitle}>How you review</span>
        {REVIEW.map(([text, done]) => (
          <CheckRow key={text} text={text} done={done} />
        ))}
      </div>
    </div>
  );
}

// One bar per day for the last 90 days: how many new kinds of work went to AI
// that day. Zero days are a short gray stub. Sample data from a fixed formula
// (quiet weekends, busier towards the end), so it doesn't reshuffle between
// renders.
const NEW_WORK: number[] = Array.from({ length: 90 }, (_, i) => {
  const weekday = i % 7; // 5 and 6 are the weekend
  const noise = ((i * 7919 + 104729) % 97) / 97; // 0–1, fixed per day
  if (weekday >= 5) return noise > 0.88 ? 1 : 0;
  const ramp = 0.35 + (i / 89) * 0.45; // more likely later in the window
  if (noise > ramp) return 0;
  return 1 + Math.floor((noise / ramp) * (2 + (i / 89) * 2.99));
});
// Shown as 45 bars: each one is two days added together.
const NEW_WORK_BARS = Array.from(
  { length: 45 },
  (_, i) => NEW_WORK[i * 2] + NEW_WORK[i * 2 + 1],
);
const NEW_WORK_MAX = Math.max(...NEW_WORK_BARS);

function OpportunityVisual() {
  return (
    <div className={`${panel} flex flex-col overflow-hidden !pb-0`}>
      <div className="flex flex-col gap-1">
        <span className={tileTitle}>
          New kinds of work you brought to AI, last 90 days
        </span>
        <span className={small}>
          Examples: hackathon scoring tool, podcast prep, meeting debriefs, a
          lead-magnet landing page. Two retries on work that didn't land the
          first time.
        </span>
      </div>
      {/* Bars stand on the footer's top rule; a day with nothing new is a gap. */}
      <div className="mt-5 flex h-36 items-end gap-1">
        {NEW_WORK_BARS.map((n, i) => (
          <div
            key={i}
            className="min-w-0 flex-1 rounded-t-[3px]"
            style={{
              height: `${(n / NEW_WORK_MAX) * 100}%`,
              backgroundColor: BLUE,
            }}
          />
        ))}
      </div>
      {/* Months as a footer: the baseline runs the panel's full width. */}
      <div className="-mx-5 flex justify-between border-t border-[#222222]/15 px-5 py-1.5 text-[12px] leading-[1.5] text-[#767676]">
        <span>Sep</span>
        <span>Oct</span>
        <span>Nov</span>
        <span>Dec</span>
      </div>
    </div>
  );
}

const WINS = [
  {
    label: "Win 1",
    title: "Shipped pod prototypes without eng",
    body: "Three working prototypes this quarter that would have waited on a sprint.",
  },
  {
    label: "Win 2",
    title: "Interviews to specs in a day",
    body: "Voice-to-PRD intake cut the gap from a week to same-day.",
  },
  {
    label: "Win 3",
    title: "Built the assessment itself",
    body: "A one-person pod shipping product, design and code.",
  },
];

// Top wins as a podium: 2nd · 1st · 3rd, each win's text standing on a block
// whose height is its place. First place gets the page's yellow. On mobile the
// blocks drop away and it reads as a plain 1-2-3 list.
const PODIUM = [
  { place: 2, order: "sm:order-1", height: "sm:h-[84px]", block: "bg-white" },
  {
    place: 1,
    order: "sm:order-2",
    height: "sm:h-[120px]",
    block: "bg-[#ffd96f]",
  },
  { place: 3, order: "sm:order-3", height: "sm:h-[56px]", block: "bg-white" },
];

function ImpactVisual() {
  return (
    <div className={`${panel} flex flex-col gap-5 overflow-hidden sm:!pb-0`}>
      <span className={tileTitle}>Your top wins</span>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-3">
        {[1, 2, 3].map((place) => {
          const p = PODIUM.find((x) => x.place === place)!;
          const w = WINS[place - 1];
          return (
            <div
              key={place}
              className={`flex min-w-0 flex-1 gap-3 sm:flex-col sm:gap-4 ${p.order}`}
            >
              {/* Mobile-only place number, beside the text. */}
              <span className="w-5 shrink-0 font-serif text-[24px] font-medium leading-none text-gray-dark sm:hidden">
                {place}
              </span>
              <div className="flex flex-col gap-1 sm:items-center sm:px-2 sm:text-center">
                <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
                  {w.title}
                </span>
                <span className={small}>{w.body}</span>
              </div>
              <div
                className={`hidden items-center justify-center rounded-t-xl sm:flex ${p.height} ${p.block}`}
              >
                <span className="font-serif text-[32px] font-medium leading-none text-gray-dark">
                  {place}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Responsible use: the same fixed safety buckets for everyone, each with a
// one-line finding and one of four states. "Unclear" is its own state — we
// couldn't tell — rather than being folded into good or bad.
type SafetyState = "good" | "watch" | "risk" | "unclear";
const SAFETY_STATES: Record<SafetyState, { label: string; tag: string }> = {
  good: { label: "Good", tag: "bg-[#e3f6ef] text-[#1f5340]" },
  watch: {
    label: "Needs improvement",
    tag: "bg-[#fff5dc] text-[#94370c]",
  },
  risk: {
    label: "At risk",
    tag: "bg-[#fee6e3] text-[#9b2219]",
  },
  unclear: {
    label: "Unclear",
    tag: "border border-dashed border-[#222222]/30 text-gray-light",
  },
};

const RESPONSIBLE: { bucket: string; finding: string; state: SafetyState }[] = [
  {
    bucket: "Sensitive data",
    finding: "Customer details sometimes go in raw.",
    state: "risk",
  },
  { bucket: "Accounts", finding: "Work account only.", state: "good" },
  {
    bucket: "Agent access",
    finding: "Broad. Some agents write without review.",
    state: "watch",
  },
  {
    bucket: "Company policy",
    finding: "Couldn't tell from your answers.",
    state: "unclear",
  },
  {
    bucket: "Tool approval",
    finding: "Approved tools only.",
    state: "good",
  },
];

function ResponsibleVisual() {
  return (
    <div className="flex flex-col divide-y divide-[#222222]/10 overflow-hidden rounded-2xl bg-gray-hover">
      {RESPONSIBLE.map((r) => {
        const st = SAFETY_STATES[r.state];
        return (
          <div key={r.bucket} className="flex items-center gap-3 px-5 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-x-3 sm:flex-row sm:items-baseline">
              <span className="shrink-0 text-[14px] font-semibold leading-[1.45] text-gray-dark sm:w-[150px]">
                {r.bucket}
              </span>
              <span
                className={`text-[14px] leading-[1.45] ${r.state === "unclear" ? "text-gray-extra-light" : "text-gray-light"}`}
              >
                {r.finding}
              </span>
            </div>
            <span
              className={`shrink-0 rounded-md px-2 py-0.5 text-[12px] font-semibold leading-[1.5] ${st.tag}`}
            >
              {st.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const VISUALS: Record<string, ReactNode> = {
  p1: <DepthVisual />,
  p2: <DelegationVisual />,
  p3: <JudgementVisual />,
  p4: <OpportunityVisual />,
  p5: <ImpactVisual />,
  p6: <ResponsibleVisual />,
};

// "Why this score" / "Suggestions to improve": a plain column on the card,
// titled like the bespoke panels above it.
function BulletList({
  label,
  items,
  className = "",
}: {
  label: string;
  items: string[];
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-2.5 ${className}`}>
      <span className={tileTitle}>{label}</span>
      <ul className="flex list-disc flex-col gap-1.5 pl-[18px]">
        {items.map((it) => (
          <li key={it} className="text-[14px] leading-[1.45] text-gray-dark">
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PrincipleCard({ p }: { p: Principle }) {
  return (
    <section id={p.id} className={card}>
      <div className="flex flex-wrap items-start justify-between gap-8">
        <div className="flex min-w-0 flex-[999_1_400px] flex-col gap-2">
          <div className="pb-2">
            <PrincipleIcon id={p.id} size={44} />
          </div>
          <h2 className={cardTitle}>{p.title}</h2>
          <p className={sub}>{p.question}</p>
        </div>
        {/* Score dial — sits directly on the card, like the scorecard's. */}
        <div className="relative h-[80px] w-[160px] shrink-0">
          <ArcMeter
            score={p.score}
            size={160}
            thickness={12}
            gap={4}
            corner={2}
            color={BLUE}
          />
          <div className="absolute inset-x-0 bottom-0 flex items-baseline justify-center gap-1">
            <span className="font-serif text-[32px] font-medium leading-none text-gray-dark">
              {p.score}
            </span>
            <span className="text-[14px] text-[#767676]">/ 5</span>
          </div>
        </div>
      </div>

      {VISUALS[p.id]}

      {/* Two plain columns split by a hairline (stacked on mobile). */}
      <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-2 sm:gap-x-8">
        <BulletList label="Why this score" items={p.why} />
        <BulletList
          label="Suggestions to improve"
          items={p.suggestions}
          className="border-t border-gray-stroke pt-6 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0"
        />
      </div>

      <CardFooter>
        <CardCta variant="outline" onClick={() => scrollToId(p.planTo)}>
          See my plan
        </CardCta>
      </CardFooter>
    </section>
  );
}

// ── Plan ────────────────────────────────────────────────────────────────────
// The three principles to work on first, in priority order: output judgement,
// responsible use, then delegation depth.
const FOCUS_IDS = ["p3", "p6", "p2"];

function Focus() {
  const focus = FOCUS_IDS.map((id) => PRINCIPLES.find((p) => p.id === id)!);
  return (
    <section id="focus" className={card}>
      <h3 className={cardTitle}>Where to focus first</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {focus.map((p) => (
          <ScoreTile key={p.id} p={p} />
        ))}
      </div>
      <CardFooter />
    </section>
  );
}

const EXPERIMENTS = [
  {
    title:
      "Strip names and details from interview transcripts before they go in",
    body: "Add it as the first step of your intake skill so it happens by default.",
    principle: "Responsible use",
    time: "15 min",
  },
  {
    title: "A three-item review checklist on PRDs and the monthly update",
    body: "Facts checked, assumptions named, one thing only you know added.",
    principle: "Output judgement",
    time: "5 min per doc",
  },
  {
    title:
      "Add a human approval to any agent that posts to Slack or edits Notion",
    body: "Review-before-send on two agents. Keeps the speed, removes the risk.",
    principle: "Responsible use",
    time: "30 min",
  },
  {
    title: "Bring AI into your weekly metrics review once",
    body: "An untouched area. Ask it to find the one number that changed most and why.",
    principle: "Opportunity awareness",
    time: "20 min",
  },
  {
    title: "Write one line after each win: what you stopped doing",
    body: "Makes the freed time visible, to you and to us next time you take this.",
    principle: "Compounding impact",
    time: "2 min",
  },
];

function Experiments() {
  return (
    <section id="experiments" className={card}>
      <div className="flex flex-col gap-2">
        <h3 className={cardTitle}>Five things to try this month</h3>
        <p className={sub}>
          Here are some best practices you can try integrating right away.
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        {EXPERIMENTS.map((e, i) => (
          <div
            key={e.title}
            className={`${tile} flex flex-wrap items-center gap-4 !py-4`}
          >
            <span className="w-7 font-serif text-[24px] font-medium leading-[1.15] text-gray-dark">
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-[999_1_300px] flex-col gap-0.5">
              <span className={tileTitle}>{e.title}</span>
              <span className={small}>{e.body}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Tag>{e.principle}</Tag>
              <Tag tone="gray">{e.time}</Tag>
            </div>
          </div>
        ))}
      </div>
      <CardFooter />
    </section>
  );
}

// Yellow stand-in thumbnail (skeleton bars) used by the build and lesson cards.
function Thumb({
  widths,
  tall = false,
  badge,
}: {
  widths: string[];
  tall?: boolean;
  badge?: string;
}) {
  return (
    <div
      className={`relative flex flex-col gap-1.5 rounded-lg bg-[#fff5dc] p-3.5 ${tall ? "h-[88px]" : "h-20"}`}
    >
      {badge && (
        <Tag tone="dark" className="absolute left-2.5 top-2.5 !py-px">
          {badge}
        </Tag>
      )}
      {widths.map((w, i) => (
        <span
          key={i}
          className={
            i === 0
              ? `h-2 rounded bg-[#ffd96f] ${tall ? "mt-[22px]" : ""}`
              : "h-1.5 rounded-[3px] bg-white"
          }
          style={{ width: w }}
        />
      ))}
    </div>
  );
}

const BUILDS = [
  {
    widths: ["60%", "90%", "70%"],
    title: "Monthly update agent, fully delegated",
    body: "Pulls Linear, Granola and Slack, drafts the PPP update; you review with the checklist instead of writing from scratch.",
    tags: ["Delegation depth", "Compounding impact"],
    meta: "Build · medium · about half a day",
  },
  {
    widths: ["40%", "85%", "60%"],
    title: "Interview intake with built-in anonymizing",
    body: "Upgrade the voice-to-PRD flow so transcripts are scrubbed and summarized before anything is stored.",
    tags: ["Responsible use", "Workflow integration"],
    meta: "Build · small · about 2 hours",
  },
  {
    widths: ["50%", "80%", "65%"],
    title: "Weekly metrics pulse",
    body: "A scheduled task that reads PostHog, flags the biggest mover, and asks you one question. Starts the analytics habit.",
    tags: ["Opportunity awareness", "Workflow integration"],
    meta: "Build · small · about 2 hours",
  },
];

function Builds() {
  return (
    <section id="builds" className={card}>
      <div className="flex flex-col gap-2">
        <h3 className={cardTitle}>What to build next</h3>
        <p className={sub}>
          Three builds, specific to your role, each tied to a gap above.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {BUILDS.map((b) => (
          <div key={b.title} className={`${tile} flex flex-col gap-2.5`}>
            <Thumb widths={b.widths} />
            <span className={tileTitle}>{b.title}</span>
            <span className={small}>{b.body}</span>
            <div className="flex flex-wrap gap-1.5">
              {b.tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
            <span className="text-[12px] leading-[1.5] text-[#767676]">
              {b.meta}
            </span>
          </div>
        ))}
      </div>
      <CardFooter />
    </section>
  );
}

const LESSONS = [
  {
    widths: ["55%", "85%"],
    badge: "Start here",
    module: "Foundations · Module 3",
    title: "Judging and owning AI output",
    body: "Review habits for work that leaves you. Directly behind lever 1.",
  },
  {
    widths: ["45%", "80%"],
    module: "Foundations · Module 6",
    title: "Data, safety and policy in practice",
    body: "The anonymizing and approval patterns in experiments 1 and 3.",
  },
  {
    widths: ["50%", "75%"],
    module: "Level 1 · Session 4",
    title: "Agents that own an outcome",
    body: "For the monthly update build. You can likely test out of the rest of Level 1.",
  },
];

function Learn() {
  return (
    <section id="learn" className={card}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-[999_1_400px] flex-col gap-2">
          <span className="flex items-center gap-1 text-[12px] leading-[1.5] text-[#767676]">
            Where you'd start <InfoIcon />
          </span>
          <h3 className={cardTitle}>Where the curriculum will help you most</h3>
          <p className={sub}>
            Not a course to start at the beginning. The three lessons that map
            to your gaps.
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Tag>Live cohort</Tag>
            <Tag>3 sessions picked for you</Tag>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {LESSONS.map((l) => (
          <div key={l.title} className="flex flex-col gap-2">
            <Thumb widths={l.widths} tall badge={l.badge} />
            <span className={eyebrow}>{l.module}</span>
            <span className={tileTitle}>{l.title}</span>
            <span className={small}>{l.body}</span>
          </div>
        ))}
      </div>
      <CardFooter>
        <CardCta>See my learning path</CardCta>
      </CardFooter>
    </section>
  );
}

// ── Scoring modal ───────────────────────────────────────────────────────────
const SCORING_ROWS: [string, string, string, string][] = [
  ["Workflow integration", "4.1", "25%", "+0.13"],
  ["Delegation depth", "4.4", "25%", "+0.13"],
  ["Output judgement", "3.1", "15%", "+0.08"],
  ["Opportunity awareness", "3.7", "15%", "+0.08"],
  ["Compounding impact", "3.4", "12%", "+0.06"],
  ["Responsible use", "2.6", "8%", "+0.04"],
];

function ScoringModal({ onClose }: { onClose: () => void }) {
  const row =
    "grid grid-cols-[2fr_1fr_1fr_1.4fr] px-5 py-2.5 text-[14px] leading-[1.45] text-gray-dark";
  const body = "text-[14px] leading-[1.45] text-gray-light";
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="How your score is built"
        className="flex max-h-full w-full max-w-[760px] flex-col gap-5 overflow-auto rounded-2xl bg-white p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className={sectionTitle}>How your score is built</h2>
            <p className={body}>
              Six principles, weighted toward the two that best show how you
              work today.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            iconOnly
            aria-label="Close"
            onClick={onClose}
          >
            <CloseIcon />
          </Button>
        </div>

        <div className="flex flex-col divide-y divide-gray-stroke overflow-hidden rounded-2xl border border-gray-stroke">
          <div className="grid grid-cols-[2fr_1fr_1fr_1.4fr] px-5 py-3 text-[12px] font-semibold leading-[1.5] text-[#767676]">
            <span>Principle</span>
            <span className="text-right">Score</span>
            <span className="text-right">Weight</span>
            <span className="text-right">+0.5 lifts overall by</span>
          </div>
          {SCORING_ROWS.map(([name, score, weight, lift]) => (
            <div key={name} className={row}>
              <span>{name}</span>
              <span className="text-right">{score}</span>
              <span className="text-right">{weight}</span>
              <span className="text-right">{lift}</span>
            </div>
          ))}
          <div className={`${row} font-semibold`}>
            <span>Overall</span>
            <span className="text-right">3.76</span>
            <span className="text-right">100%</span>
            <span />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[14px] font-semibold leading-[1.45] text-gray-dark">
            How we score
          </span>
          <p className={body}>
            Your interview and the usage summary from your AI tool are read
            against a rubric for each principle. The read is done by AI and can
            vary slightly between runs, so treat tenths as a range, not a
            verdict.
          </p>
          <p className={body}>
            If a score looks wrong, flag it on that principle. We review every
            flag and it improves the scoring for everyone.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[14px] font-semibold leading-[1.45] text-gray-dark">
            How you compare with other product people
          </span>
          <div className="flex gap-1">
            <div className="h-2 flex-1 rounded-l-full bg-[#e5e5e5]" />
            <div className="h-2 flex-1 bg-[#e5e5e5]" />
            <div className="h-2 flex-1 bg-[#e5e5e5]" />
            <div
              className="h-2 flex-1 rounded-r-full"
              style={{ backgroundColor: BLUE }}
            />
          </div>
          <div className="grid grid-cols-4 gap-1 text-[12px] leading-[1.5] text-[#767676]">
            <span>Starting · under 2.4</span>
            <span>Second · 2.4 to 2.9</span>
            <span>Third · 3.0 to 3.4</span>
            <span className="font-semibold text-[#2c42a1]">
              Top · 3.5 and up
            </span>
          </div>
          <p className={body}>
            Quartiles are cut from 212 product leaders and managers we've
            assessed, refreshed monthly. Your 3.76 sits about 0.3 above the
            top-quartile line, so a rerun wouldn't move you out of the band.
          </p>
        </div>

        <div className="flex justify-end">
          <Button
            size="md"
            variant="dark"
            className="font-semibold"
            onClick={onClose}
          >
            Got it
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Floating feedback bar ───────────────────────────────────────────────────
type Feedback = "waiting" | "asking" | "thanks" | "closed";

function Thumbs({ down = false }: { down?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
      <path
        d={
          down
            ? "M17 13V4h3v9h-3zm-3-9H6.8a2 2 0 0 0-2 1.6l-1.2 6A2 2 0 0 0 5.6 14H10v4a2 2 0 0 0 2 2l2-7V4z"
            : "M7 11v9H4v-9h3zm3 9h7.2a2 2 0 0 0 2-1.6l1.2-6A2 2 0 0 0 18.4 10H14V6a2 2 0 0 0-2-2l-2 7v9z"
        }
        fill="none"
        stroke="#222222"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FeedbackBar({
  state,
  onSet,
}: {
  state: Feedback;
  onSet: (f: Feedback) => void;
}) {
  if (state !== "asking" && state !== "thanks") return null;
  const dismiss = (
    <Button
      size="sm"
      variant="ghost"
      iconOnly
      aria-label="Dismiss"
      onClick={() => onSet("closed")}
    >
      <CloseIcon size={14} stroke="#767676" />
    </Button>
  );
  return (
    <div className="fixed bottom-6 left-1/2 z-40 flex max-w-[calc(100%-32px)] -translate-x-1/2 items-center gap-3 rounded-full border border-gray-stroke bg-white py-2 pl-5 pr-2 shadow-[0_8px_24px_rgba(34,34,34,0.12)]">
      {state === "asking" ? (
        <>
          <span className="whitespace-nowrap text-[14px] leading-[1.45] text-gray-dark">
            How does this read feel?
          </span>
          <Button
            size="sm"
            variant="secondary"
            rounded="rounded-full"
            className="!text-[14px] font-semibold"
            onClick={() => onSet("thanks")}
          >
            <Thumbs />
            Good
          </Button>
          <Button
            size="sm"
            variant="secondary"
            rounded="rounded-full"
            className="whitespace-nowrap !text-[14px] font-semibold"
            onClick={() => onSet("thanks")}
          >
            <Thumbs down />
            Not good
          </Button>
        </>
      ) : (
        <>
          <span className="whitespace-nowrap text-[14px] leading-[1.45] text-gray-dark">
            Thanks, that helps.
          </span>
          <Anchor
            to="snapshot"
            className="whitespace-nowrap text-[14px] font-semibold leading-[1.45] text-gray-dark underline"
          >
            Tell us more
          </Anchor>
        </>
      )}
      {dismiss}
    </div>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────
export default function AssessmentPlan() {
  const navigate = useNavigate();
  const [showScoring, setShowScoring] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>("waiting");
  const [active, setActive] = useState(NAV_IDS[0]);

  // Scroll-spy for the sidebar, plus the artifact's rule for the
  // feedback bar: it appears once the scorecard has scrolled out of view.
  useEffect(() => {
    const ids = NAV_IDS;
    const onScroll = () => {
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) current = id;
      }
      setActive(current);
      const snapshot = document.getElementById("snapshot");
      if (snapshot && snapshot.getBoundingClientRect().bottom < 0) {
        setFeedback((f) => (f === "waiting" ? "asking" : f));
      }
    };
    document.addEventListener("scroll", onScroll, true);
    onScroll();
    return () => document.removeEventListener("scroll", onScroll, true);
  }, []);

  const rowClass = (isActive: boolean) =>
    `flex w-full items-center rounded-lg px-3 py-[10px] text-left text-[15px] leading-[1.35] transition-colors ${
      isActive
        ? "bg-[#222222]/5 font-semibold text-gray-dark"
        : "font-medium text-gray-light hover:text-gray-dark"
    }`;

  const footerLink =
    "text-[14px] leading-[1.45] text-gray-dark underline hover:text-gray-light";

  return (
    <>
      <div className="min-h-screen bg-[#F9F8F3] pt-[70px]">
        <TopBar />

        {/* Header spans the full width; sidebar and content sit side by side below it. */}
        <div className="mx-auto flex max-w-[1240px] flex-col gap-8 px-4 pb-[100px] pt-10 sm:px-6">
          {/* Top bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckBadge size={20} />
              <span className="text-[14px] leading-[1.45] text-gray-light">
                chandler@joinleland.com
              </span>
            </div>
            <span className="text-[14px] leading-[1.45] text-gray-light">
              Completed Dec 3, 2026 ·{" "}
              <button
                type="button"
                onClick={() => navigate("/")}
                className="text-gray-dark underline decoration-dotted decoration-[1.5px] underline-offset-[3px] hover:text-gray-light"
              >
                Start over
              </button>
            </span>
          </div>

          {/* Title */}
          <div className="flex flex-col gap-3">
            <h1 className="font-serif text-[40px] font-medium leading-[1.05] tracking-[-0.01em] text-gray-dark sm:text-[56px]">
              Chandler's AI Development Plan
            </h1>
            <p className={sub}>
              Here's where you stand with AI today, and a plan for where to go
              next.
            </p>
          </div>

          <div className="flex items-start gap-6">
            {/* Sidebar — sticky beside the content: one card of nav rows for the
                results, a second for the plan. */}
            <div className="sticky top-[94px] -m-2 hidden max-h-[calc(100vh-94px)] w-[256px] shrink-0 flex-col gap-3 overflow-y-auto p-2 md:flex">
              {NAV.map((group) => (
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
              {SHOW_PLAN_CARD && (
                <div
                  className="flex shrink-0 flex-col gap-3 overflow-hidden rounded-[12px] bg-[#3a78c2] bg-cover bg-top p-4 pt-[116px]"
                  style={{ backgroundImage: `url("${planCardBg}")` }}
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-serif text-[22px] font-medium leading-[1.15] text-white">
                      Your plan is ready
                    </span>
                    <span className="text-[13px] font-medium leading-[1.45] text-white">
                      Built from your gaps and the goals you told us.
                    </span>
                  </div>
                  <Button
                    size="md"
                    variant="white"
                    rounded="rounded-full"
                    className={`w-full font-semibold ${SOLID_WHITE_HOVER}`}
                    onClick={() => scrollToId("focus")}
                  >
                    View your plan
                  </Button>
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-8">
              <Scorecard onOpenScoring={() => setShowScoring(true)} />
              <Noticed />
              <WorkMap />
              {PRINCIPLES.map((p) => (
                <PrincipleCard key={p.id} p={p} />
              ))}

              {/* Banner that opens the roadmap half of the page. */}
              <div
                className="flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-2xl bg-[#3f7cc4] bg-cover bg-bottom px-8 py-20 text-center"
                style={{ backgroundImage: `url("${cloudBg}")` }}
              >
                <h2 className="font-serif text-[44px] font-medium leading-[1.05] text-white sm:text-[56px]">
                  Your Roadmap
                </h2>
                <p className="max-w-[460px] text-[16px] font-medium leading-[1.5] text-[#ffffff]">
                  What to focus on, try, build and learn next, based on your
                  results.
                </p>
              </div>
              <Focus />
              <Experiments />
              <Builds />
              <Learn />

              {/* CTA banner */}
              <div
                className="flex flex-col items-center gap-4 rounded-2xl bg-[#3f7cc4] bg-cover bg-bottom px-8 py-20 text-center"
                style={{ backgroundImage: `url("${cloudBg}")` }}
              >
                <h2 className="max-w-[460px] font-serif text-[36px] font-medium leading-[1.1] text-white sm:text-[44px]">
                  Ready to take your next step?
                </h2>
                <Button
                  size="lg"
                  variant="white"
                  rounded="rounded-full"
                  className={`font-semibold ${SOLID_WHITE_HOVER}`}
                >
                  See my learning path →
                </Button>
                <span className="text-[13px] leading-[1.45] text-white">
                  Retake opens Jan 3. We'll check in then to see what changed.
                </span>
              </div>

              {/* Footer */}
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="flex flex-wrap gap-4">
                  <Anchor to="work" className={footerLink}>
                    Your answers, area by area
                  </Anchor>
                  <Anchor to="work" className={footerLink}>
                    Download your answers
                  </Anchor>
                  <Anchor to="focus" className={footerLink}>
                    Download PDF
                  </Anchor>
                  <Anchor to="snapshot" className={footerLink}>
                    Something looks off? Tell us
                  </Anchor>
                </div>
                <span className={`${small} max-w-[420px]`}>
                  Who can see this: you and Leland's program admins. Company
                  views show patterns across everyone, not names.
                </span>
              </div>
            </div>
          </div>
        </div>
        {showScoring && <ScoringModal onClose={() => setShowScoring(false)} />}
        <FeedbackBar state={feedback} onSet={setFeedback} />
      </div>
    </>
  );
}
