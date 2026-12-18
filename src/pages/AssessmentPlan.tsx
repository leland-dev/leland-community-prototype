import {
  Fragment,
  useEffect,
  useMemo,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/Button";
import { useSelectedCategory } from "../contexts/SelectedCategoryContext";
import { LelandOrb } from "../components/LelandOrb";
import { LelandMark } from "./ai-onboarding/LelandWordmark";
import ctaCover from "../assets/img/nature-trees.jpg";
import cloudCutout from "../assets/img/cloud-transparent.png";
import planCardBg from "../assets/img/card-bg.png";
import shareIcon from "../assets/icons/share-arrow.svg?raw";
import downloadIcon from "../assets/icons/download.svg?raw";
import retakeIcon from "../assets/icons/arrow-round.svg?raw";
import presentationIcon from "../assets/icons/presentation-board-text-chart-graph.svg?raw";
import writeIcon from "../assets/icons/write.svg?raw";
import cursorIcon from "../assets/icons/cursor-click-select.1.svg?raw";
import searchIcon from "../assets/icons/search.svg?raw";
import mailIcon from "../assets/icons/mail.svg?raw";
import directionIcon from "../assets/icons/Arrow, Location, Direction.svg?raw";
import metricsIcon from "../assets/icons/Business, Chart.7.svg?raw";
import usersIcon from "../assets/icons/users.svg?raw";
import lightBulbIcon from "../assets/icons/light-bulb.svg?raw";
import chevronDownIcon from "../assets/icons/chevron-down.svg?raw";
import dotsIcon from "../assets/icons/dots-horizontal.svg?raw";
import arrowHandIcon from "../assets/icons/arrow-hand.svg?raw";
import verizonLogo from "../assets/org-logos/verizon.svg";
import {
  ContentCard,
  ITEMS,
  type Item,
  SALES_RECOMMENDED_ITEMS,
  sectionTitle,
} from "./ProgramHub";

// AI assessment results — "Chandler's AI Development Plan". A straight port of
// the Claude artifact prototype (individual results page) into this project's
// styling: the AI Builder Program alt hub's beige page, floating sidebar card
// and white section cards. Copy and structure are unchanged from the artifact;
// all scores are illustrative sample data. Throwaway route: /assessment-plan.

// ── Shared styles ───────────────────────────────────────────────────────────
// Section card — same shell as the cards on /program/ai-builder-alt.
const card =
  "scroll-mt-[var(--section-offset,94px)] flex flex-col gap-6 rounded-2xl border border-gray-stroke bg-white p-6 sm:p-8";
// Card section heading — the hub's sectionTitle, bumped from 28px to 32px.
const cardTitle =
  "font-serif text-[32px] font-medium leading-[1.2] text-gray-dark";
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
export function Anchor({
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

export function Tag({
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
export function ArcMeter({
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
export function Meter({ score }: { score: number }) {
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
export function TopBar({
  children,
  actions,
}: {
  children?: ReactNode;
  // Replaces the default Share / Download buttons on the right.
  actions?: ReactNode;
}) {
  return (
    <>
      {/* A fade in the page's beige behind the pill: solid down to the pill's
          bottom edge, then clearing, so content scrolling up disappears
          before it reaches the bar instead of showing above and around it. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-30 h-[104px] bg-gradient-to-b from-[#F9F8F3] from-[62%] to-[#F9F8F3]/0"
      />
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 mx-auto max-w-[1240px] px-4 pt-4 sm:px-6">
        <div className="pointer-events-auto relative flex h-[54px] w-full items-center justify-between gap-4 rounded-full border border-black/5 bg-white/90 pl-5 pr-1.5 shadow-[0_2px_12px_rgba(16,24,40,0.06)] backdrop-blur-md">
          <div className="flex items-center gap-3">
            <LelandMark className="h-[22px] w-[22px] text-gray-dark" />
            <span className="text-black/30">×</span>
            <img src={verizonLogo} alt="Verizon" className="h-[18px] w-auto" />
          </div>
          {/* Optional centre slot — the admin view puts its tabs here. */}
          {children && (
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              {children}
            </div>
          )}
          <div className="flex items-center gap-2">
            {actions ?? (
              <>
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
              </>
            )}
          </div>
        </div>
      </div>
    </>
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

export function CardFooter({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-[1_1_280px] flex-wrap items-center gap-3">
        {children}
      </div>
      <button
        type="button"
        className="ml-auto inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-[14px] font-medium leading-[1.2] text-gray-extra-light transition-colors hover:text-gray-light"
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
export const NAV: { name: string; entries: NavEntry[] }[] = [
  {
    name: "Your results",
    entries: [
      { label: "Your results" },
      { id: "snapshot", text: "Scorecard" },
      { id: "saw", text: "What we noticed" },
      { id: "work", text: "Your work with AI" },
      { label: "Breakdown" },
      { id: "p4", text: "Opportunity awareness" },
      { id: "p1", text: "Workflow integration" },
      { id: "p2", text: "Delegation depth" },
      { id: "p3", text: "Output judgement" },
      { id: "p5", text: "Compounding impact" },
      { id: "p6", text: "Responsible use" },
    ],
  },
  {
    name: "Your roadmap",
    entries: [
      { label: "Your roadmap" },
      { id: "roadmap", text: "What you'll build" },
      { id: "experiments", text: "Quick fixes" },
      { id: "program", text: "Your program" },
    ],
  },
];

// The same sections as a single row, for the floating bar the embedded page
// uses in place of the sidebar: results, then the roadmap. The six principles
// fold into one "Breakdown" entry.
const TOC: { label: string; ids: string[] }[][] = [
  [
    { label: "Scorecard", ids: ["snapshot"] },
    { label: "What we noticed", ids: ["saw"] },
    { label: "Your work", ids: ["work"] },
    { label: "Breakdown", ids: ["p4", "p1", "p2", "p3", "p5", "p6"] },
  ],
  [
    { label: "What you'll build", ids: ["roadmap"] },
    { label: "Quick fixes", ids: ["experiments"] },
    { label: "Your program", ids: ["program"] },
  ],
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
  // The three organisation-level principles, used on the admin report.
  // Strategic clarity — an arrow: one direction everyone can read.
  strategy: [
    [0, 2],
    [1.33, 2],
    [2.67, 2],
    [4, 2],
    [2.67, 0.67],
    [2.67, 3.33],
  ],
  // Infrastructure readiness — a solid block: the footing everything sits on.
  infra: [
    [0.67, 0.67],
    [2, 0.67],
    [3.33, 0.67],
    [0.67, 2],
    [2, 2],
    [3.33, 2],
    [0.67, 3.33],
    [2, 3.33],
    [3.33, 3.33],
  ],
  // Shared learning — a hub with spokes: what one person learns reaches all.
  sharing: [
    [2, 2],
    [2, 0.67],
    [2, 3.33],
    [0.67, 2],
    [3.33, 2],
    [0, 0],
    [4, 0],
    [0, 4],
    [4, 4],
  ],
};

export function PrincipleIcon({
  id,
  size = 32,
}: {
  id: string;
  size?: number;
}) {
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
  // The breakdown card's plain-language headline and the line under it.
  headline: string;
  summary: string;
  score: number;
  level: string;
  weight: string;
  why: string[];
  suggestions: string[];
  planTo: string;
};

const PRINCIPLES: Principle[] = [
  {
    id: "p4",
    n: "01",
    title: "Opportunity awareness",
    question:
      "Am I identifying what AI should take off my plate and knowing when to turn to it?",
    headline: "How well do you spot work for AI?",
    summary:
      "How often you notice what AI could take off your plate, and whether you reach for it when it counts.",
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
    planTo: "level-5",
  },
  {
    id: "p1",
    n: "02",
    title: "Workflow integration",
    question: "Is AI doing real work across the core parts of my job?",
    headline: "How much of your job runs on AI?",
    summary:
      "How many core parts of your work AI has a real hand in, and how central it is to each.",
    score: 4.1,
    level: "Level 4 · A regular part of most core work",
    weight: "25% of overall",
    why: [
      "AI is your first move on new work, and prototyping has been redesigned around it.",
      "Specs, comms, strategy and interviews use it regularly; analytics is light and people work is untouched.",
      "A 5 means every core area is rebuilt around AI, not just assisted by it.",
    ],
    suggestions: [
      "Redesign interviews → spec end to end around AI.",
      "Bring AI into your weekly metrics review.",
      "Try AI once on 1:1 prep.",
    ],
    planTo: "level-5",
  },
  {
    id: "p2",
    n: "03",
    title: "Delegation depth",
    question:
      "How deep does my use of AI go, from one-off questions to recurring work it runs for me?",
    headline: "How much do you hand off to AI?",
    summary:
      "How far you go beyond one-off questions, from setups you reuse to recurring work AI runs for you.",
    score: 4.4,
    level: "Level 4 · Systems that run with little input",
    weight: "25% of overall",
    why: [
      "Seven reusable systems built, five still running, with saved context you actually maintain.",
      "A third of your AI time is automation or delegation, which is rare.",
      "A 5 hands whole outcomes to agents you oversee. Today yours assist, and two went quiet without a retire call.",
    ],
    suggestions: [
      "Hand the monthly product update fully to an agent.",
      "Decide on the two quiet systems: fix or retire.",
    ],
    planTo: "level-4",
  },
  {
    id: "p3",
    n: "04",
    title: "Output judgement",
    question:
      "Am I good at judging the quality of what AI gives me, and do I take full ownership of its output?",
    headline: "How well do you judge AI's work?",
    summary:
      "How clearly you brief AI, how carefully you check its work, and whether you own the result.",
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
    planTo: "level-3",
  },
  {
    id: "p5",
    n: "05",
    title: "Compounding impact",
    question:
      "Is AI freeing me to do my highest-value work and expanding what I can accomplish?",
    headline: "What is AI freeing you up to do?",
    summary:
      "Whether the time AI saves goes to your highest-value work, and how much more you can take on.",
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
    planTo: "level-4",
  },
  {
    id: "p6",
    n: "06",
    title: "Responsible use",
    question:
      "Do I use AI safely and within my company's policies, and feel confident doing it?",
    headline: "How safely do you use AI?",
    summary:
      "Whether you handle sensitive information with care, stay within company policy, and feel confident doing it.",
    score: 2.6,
    level: "Level 2–3 · Aware, not yet deliberate",
    weight: "8% of overall",
    why: [
      "You use a work account and know the policy.",
      "Customer interview details go in unstripped.",
      "A couple of agents can change things with no review. At a 4, safe is the default.",
    ],
    suggestions: [
      "Build transcript anonymizing into your intake skill.",
      "Require approval on agents that write to Slack or Notion.",
    ],
    planTo: "level-3",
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

// A small roll-up of the scorecard for another page (the program hub's Home):
// the header and the overall dial only. "Details" opens the full assessment.
export function ScorecardPreview({ to }: { to: string }) {
  const navigate = useNavigate();
  return (
    <section className={card}>
      <div className="flex flex-wrap items-start justify-between gap-8">
        <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-2">
          <h2 className={cardTitle}>Your progress</h2>
          <p className={`${sub} max-w-[560px]`}>
            How you work with AI today: where you're strongest, and where your
            next step is.
          </p>
        </div>
        <div className="flex flex-[0_1_240px] flex-col items-end gap-2">
          <LevelDial />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <CardCta variant="outline" onClick={() => navigate(to)}>
          Details
        </CardCta>
        <CardCta variant="outline">
          <InlineIcon svg={retakeIcon} className="h-4 w-4" />
          Retake
        </CardCta>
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
// is where the opportunities are, so the whole quadrant is washed blue, named
// by a handwritten note, and its pills are the only solid-blue things on the map.
type PillKind = "neutral" | "opportunity";
const PILL: Record<PillKind, string> = {
  neutral: "border border-gray-stroke bg-white text-gray-dark",
  opportunity:
    "bg-[#2c42a1] text-white shadow-[0px_4px_10px_-2px_rgba(44,66,161,0.35)]",
};

// Each item also carries what its hover card says: where it sits on each
// axis in words, and what we saw. Sample data,
// written to agree with the scores and suggestions further down the page.
type WorkItem = {
  text: string;
  left: string;
  top: string;
  kind: PillKind;
  use: [label: string, level: number]; // level is 1–4, for the meter
  impact: [label: string, level: number];
  saw: string;
};

const WORK_ITEMS: WorkItem[] = [
  {
    text: "Prototyping and building",
    left: "82%",
    top: "24%",
    kind: "neutral",
    use: ["Daily", 4],
    impact: ["High", 4],
    saw: "Rebuilt around AI. Your prototypes are doing work that used to take other people.",
  },
  {
    text: "PRDs and specs",
    left: "62%",
    top: "34%",
    kind: "neutral",
    use: ["Regular", 3],
    impact: ["High", 3],
    saw: "AI drafts most of them, but drafts often go out on a first pass.",
  },
  {
    text: "Prioritization and roadmap",
    left: "19%",
    top: "30%",
    kind: "opportunity",
    use: ["Rare", 1],
    impact: ["High", 4],
    saw: "You spend a lot of time here, and AI has barely touched it.",
  },
  {
    text: "Data analysis and metrics",
    left: "33%",
    top: "42%",
    kind: "opportunity",
    use: ["Light", 2],
    impact: ["High", 3],
    saw: "Analytics use is light, and your weekly metrics review hasn't used AI at all.",
  },
  {
    text: "Customer interview follow-up",
    left: "26%",
    top: "62%",
    kind: "neutral",
    use: ["Light", 2],
    impact: ["Medium", 2],
    saw: "You use AI on transcripts, but customer details go in unstripped.",
  },
  {
    text: "Email and messages",
    left: "18%",
    top: "84%",
    kind: "neutral",
    use: ["Rare", 1],
    impact: ["Low", 1],
    saw: "Little AI use here, and little to gain from adding more.",
  },
  {
    text: "Status updates",
    left: "72%",
    top: "70%",
    kind: "neutral",
    use: ["Regular", 3],
    impact: ["Low", 2],
    saw: "AI helps with each one, but they still take the hours you said you wanted back.",
  },
];

// A four-step meter for the hover card. Filled steps run light to dark, ending
// on the blue of the opportunity pills.
const METER_BLUES = ["#a9b9ec", "#8094dc", "#566bc0", "#2c42a1"];
function WorkMeter({
  label,
  value,
}: {
  label: string;
  value: [string, number];
}) {
  return (
    <div className="flex flex-1 flex-col gap-1.5">
      <span className="text-[12px] font-medium leading-[1.3] text-gray-extra-light">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <span className="flex gap-[3px]" aria-hidden>
          {[1, 2, 3, 4].map((n) => (
            <span
              key={n}
              className="h-1.5 w-3.5 rounded-full"
              style={{
                background: n <= value[1] ? METER_BLUES[n - 1] : "#2222221a",
              }}
            />
          ))}
        </span>
        <span className="text-[13px] font-semibold leading-[1.3] text-gray-dark">
          {value[0]}
        </span>
      </div>
    </div>
  );
}

// One piece of work on the map: its pill, and a card that opens on hover or
// keyboard focus. The card opens away from the nearest edges so it stays
// inside the chart.
function WorkPill({ item }: { item: WorkItem }) {
  const x = parseFloat(item.left);
  const y = parseFloat(item.top);
  const side =
    x < 30 ? "left-0" : x > 70 ? "right-0" : "left-1/2 -translate-x-1/2";
  const edge = y < 45 ? "top-full pt-2" : "bottom-full pb-2";
  return (
    <span
      tabIndex={0}
      className="group absolute z-[1] -translate-x-1/2 -translate-y-1/2 cursor-default outline-none hover:z-20 focus-visible:z-20"
      style={{ left: item.left, top: item.top }}
    >
      <span
        className={`block whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold leading-[1.45] transition-transform duration-200 group-hover:scale-[1.04] group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-gray-dark ${PILL[item.kind]}`}
      >
        {item.text}
      </span>
      <span
        role="tooltip"
        className={`pointer-events-none invisible absolute w-[280px] opacity-0 transition-[opacity,visibility] duration-150 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 ${side} ${edge}`}
      >
        <span className="flex flex-col gap-3 whitespace-normal rounded-xl border border-gray-stroke bg-white p-4 text-left shadow-[0px_12px_24px_-6px_rgba(16,24,40,0.16),0px_2px_6px_rgba(16,24,40,0.06)]">
          <span className="text-[14px] font-semibold leading-[1.3] text-gray-dark">
            {item.text}
          </span>
          <span className="flex gap-4">
            <WorkMeter label="Your AI usage" value={item.use} />
            <WorkMeter label="Potential impact" value={item.impact} />
          </span>
          <span className="text-[13px] leading-[1.45] text-gray-light">
            {item.saw}
          </span>
        </span>
      </span>
    </span>
  );
}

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

// Temporary: a three-dot menu for switching between design options of a
// section, so the picker stays out of sight until it's wanted.
export function VariantMenu({
  options,
  value,
  onChange,
}: {
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative shrink-0">
      <Button
        size="md"
        variant="ghost"
        iconOnly
        aria-label="Choose a layout"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <InlineIcon svg={dotsIcon} className="h-5 w-5" />
      </Button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 flex w-56 flex-col rounded-2xl border border-gray-stroke bg-white p-2 shadow-lg"
        >
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              role="menuitemradio"
              aria-checked={o.id === value}
              onClick={() => {
                onChange(o.id);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-[14px] font-medium leading-[1.2] transition-colors hover:bg-gray-hover ${
                o.id === value ? "text-gray-dark" : "text-gray-light"
              }`}
            >
              {o.label}
              {o.id === value && (
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-gray-dark"
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const WORK_MAP_VARIANTS = [
  { id: "note", label: "Handwritten note" },
  { id: "legend", label: "Legend" },
];

function WorkMap() {
  const [variant, setVariant] = useState("legend");
  const legend = variant === "legend";
  const axis = "absolute text-[12px] font-medium leading-[1.5] text-[#767676]";
  return (
    <section id="work" className={card}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2 className={cardTitle}>Your work, and where AI shows up</h2>
          <p className={sub}>
            The recurring work in your role, plotted by how much you use AI
            today against how much we think AI could change the outcome.
          </p>
        </div>
        {/* Temporary: switch between the two ways of naming the quadrant. */}
        <VariantMenu
          options={WORK_MAP_VARIANTS}
          value={variant}
          onChange={setVariant}
        />
      </div>

      <div className="flex flex-col gap-4">
        {/* Option B: the quadrant's name as a legend above the chart, keyed
            to the blue pills with a dot. */}
        {legend && (
          <div className="flex items-center gap-2">
            <span
              aria-hidden
              className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2c42a1]"
            />
            <span className="text-[13px] font-medium leading-[1.5] text-gray-light">
              Your biggest opportunities
            </span>
          </div>
        )}
        <div className={`relative h-[420px] ${legend ? "" : "mt-9"}`}>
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
          {/* The opportunity quadrant: the whole top-left quarter is washed
              blue, flush to both axes. */}
          <div
            aria-hidden
            className="absolute bottom-1/2 left-0 right-1/2 top-0 rounded-tl-2xl bg-[#e2ecfb]/70"
          />
          {/* Option A: its name, as a handwritten note above the graph, with a
              hand-drawn arrow that runs down into the quadrant. */}
          {!legend && (
            <div className="pointer-events-none absolute bottom-full left-1 z-10 mb-5 text-[#2c42a1]">
              <span
                className="block -rotate-2 whitespace-nowrap text-[24px] font-semibold leading-[1.2]"
                style={{ fontFamily: "'Caveat', 'Bradley Hand', cursive" }}
              >
                Your biggest opportunities
              </span>
              <InlineIcon
                svg={arrowHandIcon}
                className="absolute left-full top-[45%] ml-1.5 h-[26.5px] w-[35.5px]"
              />
            </div>
          )}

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
            Your AI usage
          </span>
          <span className={`${axis} right-0 top-[calc(50%+8px)]`}>
            Your AI usage
          </span>

          {WORK_ITEMS.map((w) => (
            <WorkPill key={w.text} item={w} />
          ))}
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
export function InlineIcon({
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

function DelegationRungs() {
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

// ── Delegation depth: other ways to picture it ──────────────────────────────
// Temporary: six alternatives to the rungs-and-systems panels, each answering
// a different question about how much gets handed off. Pick one (or two) and
// delete the rest. All sample data, written to agree with the "Why this
// score" notes: seven systems built, five running, two gone quiet, and agents
// that assist but don't yet own an outcome.
const note = "text-[12px] leading-[1.5] text-[#767676]";
// You is a quiet gray (a step darker than the panel it sits on), AI is pale
// blue, and a step they share is solid dark blue.
const WHO_CHIP = {
  you: "bg-[#222222]/[0.07] text-gray-dark",
  ai: "border border-[#2c42a1]/25 bg-[#e2ecfb] text-[#2c42a1]",
  both: "bg-[#2c42a1] text-white",
};
const WHO_LABEL = { you: "You", ai: "AI", both: "Both" };
type Who = keyof typeof WHO_CHIP;

// A · Who does which part — each recurring job split into start, middle and
// finish, coloured by who does it.
const HANDOFF_PARTS: [string, Who, Who, Who][] = [
  ["Weekly product sync prep", "ai", "ai", "you"],
  ["Chief of Staff digest", "ai", "ai", "you"],
  ["Interviews to PRD", "you", "ai", "you"],
  ["Monthly product update", "you", "ai", "you"],
  ["Status updates", "you", "both", "you"],
  ["Weekly metrics review", "you", "you", "you"],
  ["Roadmap prioritization", "you", "you", "you"],
];

function DelegationParts() {
  return (
    <div className={`${panel} flex flex-col gap-4`}>
      <div className="grid grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))] items-center gap-x-2 gap-y-2">
        <span />
        {["Starts it", "Does the work", "Signs off"].map((h) => (
          <span
            key={h}
            className="text-[12px] font-medium leading-[1.3] text-gray-extra-light"
          >
            {h}
          </span>
        ))}
        {HANDOFF_PARTS.map(([job, ...parts]) => (
          <Fragment key={job}>
            <span className="pr-2 text-[13px] font-medium leading-[1.35] text-gray-dark">
              {job}
            </span>
            {parts.map((who, i) => (
              <span
                key={i}
                className={`flex h-7 items-center justify-center rounded-md text-[12px] font-semibold leading-none ${WHO_CHIP[who]}`}
              >
                {WHO_LABEL[who]}
              </span>
            ))}
          </Fragment>
        ))}
      </div>
      <span className={note}>
        AI does the middle of five of your seven recurring jobs. You still sign
        off on every one and start most of them. At a 5, the first two columns
        are blue and you only approve.
      </span>
    </div>
  );
}

// B · How long the leash is — every system on one autonomy scale. The last
// stop is empty, which is the gap between a 4 and a 5.
const LEASH_STOPS = [
  "You ask each time",
  "Reusable setup",
  "Runs on a schedule",
  "Acts and reports back",
  "Owns the outcome",
];
// [system, stop (0–4), still running?]
const LEASH_SYSTEMS: [string, number, boolean][] = [
  ["Interview summary skill", 1, false],
  ["Release notes skill", 1, true],
  ["Podcast prep agent", 2, false],
  ["Weekly product sync prep", 2, true],
  ["Standup digest", 2, true],
  ["Voice-to-PRD intake", 3, true],
  ["Chief of Staff agent", 3, true],
];

function DelegationLeash() {
  return (
    <div className={`${panel} flex flex-col gap-4`}>
      <div className="grid grid-cols-1 gap-x-2 gap-y-4 sm:grid-cols-5">
        {LEASH_STOPS.map((stop, s) => {
          const here = LEASH_SYSTEMS.filter(([, at]) => at === s);
          return (
            <div key={stop} className="flex flex-col gap-2.5">
              {/* The scale: a dot per stop on one line (desktop only). */}
              <div className="hidden items-center sm:flex">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${here.length ? "bg-[#2c42a1]" : "border border-[#949494] bg-white"}`}
                />
                {s < LEASH_STOPS.length - 1 && (
                  <span className="ml-1 h-px flex-1 bg-[#222222]/15" />
                )}
              </div>
              <span className="text-[12px] font-semibold leading-[1.3] text-gray-dark">
                {stop}
              </span>
              <div className="flex flex-col gap-1.5">
                {here.map(([name, , running]) => (
                  <span
                    key={name}
                    className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] font-medium leading-[1.3] ${
                      running
                        ? "bg-white text-gray-dark shadow-[0px_1px_2px_rgba(16,24,40,0.06)]"
                        : "border border-dashed border-[#222222]/25 text-gray-light"
                    }`}
                  >
                    <span
                      aria-hidden
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: running ? GREEN : "#E0A100" }}
                    />
                    {name}
                  </span>
                ))}
                {here.length === 0 && (
                  <span className="rounded-md border border-dashed border-[#222222]/25 px-2 py-1.5 text-[12px] leading-[1.3] text-gray-extra-light">
                    {s === 0 ? "None" : "Nothing here yet"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <span className={note}>
        Seven systems: five running (green), two gone quiet (yellow). Your two
        furthest along act and report back, but none owns an outcome yet. That
        empty last stop is what a 5 looks like.
      </span>
    </div>
  );
}

// C · What ran without you — last week's AI runs, one square each, split by
// who started them. [day, you started, started itself]
const RUNS_WEEK: [string, number, number][] = [
  ["Mon", 6, 2],
  ["Tue", 5, 1],
  ["Wed", 7, 2],
  ["Thu", 4, 1],
  ["Fri", 6, 2],
  ["Sat", 2, 1],
  ["Sun", 2, 0],
];

function DelegationRuns() {
  const self = RUNS_WEEK.reduce((n, [, , s]) => n + s, 0);
  const total = RUNS_WEEK.reduce((n, [, y, s]) => n + y + s, 0);
  return (
    <div
      className={`${panel} flex flex-wrap items-end justify-between gap-x-10 gap-y-6`}
    >
      <div className="flex max-w-[280px] flex-col gap-2">
        <span className="font-serif text-[44px] font-medium leading-none text-gray-dark">
          {self} of {total}
        </span>
        <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
          AI runs last week started without you
        </span>
        <span className={note}>
          Mostly the Monday sync prep and the daily Chief of Staff digest.
          Typical for your role is fewer than 1 in 20.
        </span>
        <div className="flex items-center gap-4 pt-2">
          {[
            [BLUE, "Started itself"],
            ["#2222221f", "You started"],
          ].map(([color, label]) => (
            <span
              key={label}
              className="flex items-center gap-1.5 text-[12px] leading-[1.3] text-gray-light"
            >
              <span
                className="h-2.5 w-2.5 rounded-[3px]"
                style={{ background: color }}
              />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-end gap-3">
        {RUNS_WEEK.map(([day, you, auto]) => (
          <div key={day} className="flex flex-col items-center gap-2">
            <div className="flex flex-col-reverse gap-1">
              {Array.from({ length: auto }, (_, i) => (
                <span
                  key={`a${i}`}
                  className="h-3.5 w-7 rounded-[4px]"
                  style={{ background: BLUE }}
                />
              ))}
              {Array.from({ length: you }, (_, i) => (
                <span
                  key={`y${i}`}
                  className="h-3.5 w-7 rounded-[4px] bg-[#222222]/[0.12]"
                />
              ))}
            </div>
            <span className="text-[12px] font-medium leading-none text-gray-extra-light">
              {day}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// D · How it has changed — nine months of sessions by kind, with a marker for
// each system built or gone quiet. [month, % reusable, % automated, event]
const DEPTH_MONTHS: [string, number, number, string?][] = [
  ["Mar", 10, 0],
  ["Apr", 14, 2, "built"],
  ["May", 20, 5, "built"],
  ["Jun", 26, 10, "built 2"],
  ["Jul", 30, 16, "built"],
  ["Aug", 32, 22, "built"],
  ["Sep", 34, 27, "built"],
  ["Oct", 35, 31, "1 quiet"],
  ["Nov", 36, 32, "1 quiet"],
];
const DEPTH_KEY: [string, string][] = [
  ["#2c42a1", "Runs on its own"],
  ["#80aced", "Reusable setup"],
  ["#22222220", "One-off ask"],
];

function DelegationTrend() {
  return (
    <div className={`${panel} flex flex-col gap-4`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {DEPTH_KEY.map(([color, label]) => (
          <span
            key={label}
            className="flex items-center gap-1.5 text-[12px] leading-[1.3] text-gray-light"
          >
            <span
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{ background: color }}
            />
            {label}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        {DEPTH_MONTHS.map(([month, reusable, auto, event]) => (
          <div key={month} className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex h-[140px] flex-col gap-[2px] overflow-hidden rounded-md">
              <span
                style={{
                  flex: 100 - reusable - auto,
                  background: DEPTH_KEY[2][0],
                }}
              />
              <span style={{ flex: reusable, background: DEPTH_KEY[1][0] }} />
              {auto > 0 && (
                <span style={{ flex: auto, background: DEPTH_KEY[0][0] }} />
              )}
            </div>
            <span className="text-center text-[12px] font-medium leading-none text-gray-extra-light">
              {month}
            </span>
            <span
              className={`truncate text-center text-[11px] font-semibold leading-[1.3] ${event?.includes("quiet") ? "text-[#94370c]" : "text-[#1f5340]"}`}
            >
              {event
                ? event.includes("quiet")
                  ? event
                  : `+ ${event}`
                : "\u00a0"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// E · One job, before and after — the monthly product update as it runs
// today, and as it would at a 5.
const UPDATE_FLOWS: {
  title: string;
  summary: string;
  steps: [Who, string][];
}[] = [
  {
    title: "Today",
    summary: "6 steps, 4 of them yours",
    steps: [
      ["you", "Pull the month's changes from Linear"],
      ["ai", "Draft the update from your notes"],
      ["you", "Fix the numbers and the framing"],
      ["ai", "Reformat for Slack and Notion"],
      ["you", "Paste it into both"],
      ["you", "Send"],
    ],
  },
  {
    title: "At a 5",
    summary: "5 steps, 1 of them yours",
    steps: [
      ["ai", "Gathers the month's changes on the 1st"],
      ["ai", "Drafts the update"],
      ["ai", "Checks every number against the source"],
      ["you", "Approve, or send back with a note"],
      ["ai", "Posts to Slack and Notion"],
    ],
  },
];

function DelegationBeforeAfter() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {UPDATE_FLOWS.map((flow) => (
        <div key={flow.title} className={`${panel} flex flex-col gap-4`}>
          <div className="flex flex-col gap-0.5">
            <span className={tileTitle}>
              Monthly product update: {flow.title.toLowerCase()}
            </span>
            <span className={note}>{flow.summary}</span>
          </div>
          <ol className="relative flex flex-col gap-2.5">
            <span
              aria-hidden
              className="absolute bottom-3 left-[17px] top-3 w-px bg-[#222222]/15"
            />
            {flow.steps.map(([who, step]) => (
              <li key={step} className="relative flex items-center gap-3">
                <span
                  className={`flex h-6 w-9 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold leading-none ${WHO_CHIP[who]}`}
                >
                  {WHO_LABEL[who]}
                </span>
                <span className="text-[13px] leading-[1.4] text-gray-dark">
                  {step}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

// F · What to hand off next — the work still done by hand, ranked by how
// ready it is to delegate. [job, how often and how regular, readiness 1–4,
// readiness in words]
const HANDOFF_NEXT: [string, string, number, string][] = [
  ["Monthly product update", "Monthly · same steps every time", 4, "Ready now"],
  ["Weekly metrics review", "Weekly · same five numbers", 3, "Close"],
  ["1:1 prep", "Weekly · varies by person", 2, "Needs a setup first"],
  [
    "Roadmap trade-off write-ups",
    "Quarterly · different every time",
    1,
    "Keep for now",
  ],
];

function DelegationNext() {
  return (
    <div className={`${panel} flex flex-col gap-4`}>
      <ol className="flex flex-col divide-y divide-[#222222]/10 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
        {HANDOFF_NEXT.map(([job, shape, ready, word], i) => (
          <li key={job} className="flex items-center gap-4 py-3.5">
            <span
              aria-hidden
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-[13px] font-semibold leading-none text-gray-light"
            >
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-[14px] font-semibold leading-[1.35] text-gray-dark">
                {job}
              </span>
              <span className={small}>{shape}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="hidden text-[13px] font-medium leading-[1.3] text-gray-light sm:block">
                {word}
              </span>
              <span className="flex gap-[3px]" aria-hidden>
                {[1, 2, 3, 4].map((n) => (
                  <span
                    key={n}
                    className="h-1.5 w-3.5 rounded-full"
                    style={{
                      background: n <= ready ? METER_BLUES[n - 1] : "#2222221a",
                    }}
                  />
                ))}
              </span>
            </div>
          </li>
        ))}
      </ol>
      <span className={note}>
        Ranked by how often each job comes round and how alike each run is. The
        more regular the work, the sooner an agent can own it.
      </span>
    </div>
  );
}

const DELEGATION_VARIANTS = [
  {
    id: "leash",
    label: "How long the leash is",
    View: DelegationLeash,
  },
  {
    id: "parts",
    label: "Who does which part",
    View: DelegationParts,
  },
  {
    id: "runs",
    label: "What ran without you",
    View: DelegationRuns,
  },
  {
    id: "trend",
    label: "How it has changed",
    View: DelegationTrend,
  },
  {
    id: "beforeafter",
    label: "One job, before and after",
    View: DelegationBeforeAfter,
  },
  {
    id: "next",
    label: "What to hand off next",
    View: DelegationNext,
  },
  {
    id: "rungs",
    label: "Rungs and systems (original)",
    View: DelegationRungs,
  },
];

function DelegationVisual() {
  const [variant, setVariant] = useState("leash");
  const { View } = DELEGATION_VARIANTS.find((v) => v.id === variant)!;
  return (
    <div className="relative">
      <View />
      {/* Temporary: the option picker, floating faintly over the panel's
          top-right corner until it's hovered or focused. */}
      <div className="absolute right-1.5 top-1.5 z-10 opacity-40 transition-opacity duration-150 focus-within:opacity-100 hover:opacity-100">
        <VariantMenu
          options={DELEGATION_VARIANTS}
          value={variant}
          onChange={setVariant}
        />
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
export function CheckBadge({ size = 18 }: { size?: number }) {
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

// Opportunity awareness: breadth against peers. The 16 most common things product
// people use AI for, most common first. Tiles they have done are filled green
// with a check; the rest are open slots. The share of peers orders the list
// but isn't shown. Each also has a line on what the use is, for its tooltip.
// [use, % of peers, done?, what it is]
const PLAYBOOK: [string, number, boolean, string][] = [
  [
    "Draft a PRD",
    91,
    true,
    "Turning notes, research and a rough idea into a first-draft product spec.",
  ],
  [
    "Summarize interviews",
    84,
    true,
    "Pulling the themes, quotes and open questions out of customer call transcripts.",
  ],
  [
    "Prep for a meeting",
    79,
    true,
    "Getting a brief on the people, context and decisions before you walk in.",
  ],
  [
    "Draft stakeholder comms",
    76,
    true,
    "Writing the update, announcement or ask that goes to leadership or other teams.",
  ],
  [
    "Analyze a metrics dip",
    68,
    false,
    "Asking AI to dig through the data and suggest why a number moved.",
  ],
  [
    "Write status updates",
    66,
    true,
    "Turning the week's tickets and notes into a progress update.",
  ],
  [
    "Research a competitor",
    61,
    true,
    "Gathering what a competitor shipped, charges and says about itself, in one summary.",
  ],
  [
    "Rank a backlog",
    54,
    false,
    "Scoring a list of requests against your goals to get a first-pass priority order.",
  ],
  [
    "Synthesize support tickets",
    49,
    false,
    "Grouping a pile of tickets into themes, with how often each comes up.",
  ],
  [
    "Build a prototype",
    44,
    true,
    "Making a clickable or working version of an idea without waiting on engineering.",
  ],
  [
    "Debrief a meeting",
    42,
    true,
    "Turning a recording or notes into decisions, owners and follow-ups.",
  ],
  [
    "Prep a 1:1",
    41,
    false,
    "Pulling together what's happened since last time and what to raise.",
  ],
  [
    "Write interview scorecards",
    37,
    false,
    "Drafting the questions and what good looks like for each stage of a hiring loop.",
  ],
  [
    "Pressure-test a strategy",
    35,
    true,
    "Having AI argue the other side, find the gaps and name what could go wrong.",
  ],
  [
    "Draft a job description",
    33,
    false,
    "Writing a first version of a role's scope, requirements and pitch.",
  ],
  [
    "Build an internal tool",
    12,
    true,
    "Building a small app or script your team uses, like a tracker or a scoring tool.",
  ],
];

// Where a tile's tooltip sits, by column: flush to the tile's outer edge in
// the first and last columns (two on phones, four from sm up), centred
// otherwise, so it never runs off the panel.
const TIP_ALIGN = [
  "left-0",
  "right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2",
  "left-0 sm:left-1/2 sm:-translate-x-1/2",
  "right-0",
];

function OpportunityVisual() {
  return (
    <div className={panel}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PLAYBOOK.map(([use, , isDone, about], i) => (
          <div
            key={use}
            tabIndex={0}
            className={`group relative flex cursor-default flex-col items-start gap-2.5 rounded-xl p-3.5 outline-none hover:z-10 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-dark ${
              isDone
                ? "bg-white text-gray-dark shadow-[0px_1px_2px_rgba(16,24,40,0.06)]"
                : "border border-dashed border-[#222222]/25 bg-[#222222]/5 text-gray-light"
            }`}
          >
            {/* Done: a white check in a green circle. Not yet: the same
                circle, empty, so the titles line up across the row. */}
            {isDone ? (
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                style={{ background: GREEN }}
              >
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 14 14"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M2.5 7.5l3 2.8L11.5 4"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            ) : (
              <span
                aria-hidden
                className="h-5 w-5 shrink-0 rounded-full border border-dashed border-[#222222]/30"
              />
            )}
            <span
              className={`text-[13px] leading-[1.35] ${isDone ? "font-semibold" : "font-medium"}`}
            >
              {use}
            </span>
            {/* What this use is, on hover or keyboard focus. */}
            <span
              role="tooltip"
              className={`pointer-events-none invisible absolute bottom-full z-10 mb-2 w-[220px] rounded-lg bg-gray-dark px-3 py-2 text-[12px] font-normal leading-[1.45] text-white opacity-0 shadow-[0px_8px_16px_-4px_rgba(16,24,40,0.2)] transition-[opacity,visibility] duration-150 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 ${TIP_ALIGN[i % 4]}`}
            >
              {about}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const WINS = [
  {
    title: "Shipped pod prototypes without eng",
    body: "Three working prototypes this quarter that would have waited on a sprint.",
    stat: "3",
    unit: "prototypes shipped",
  },
  {
    title: "Interviews to specs in a day",
    body: "Voice-to-PRD intake cut the gap from a week to same-day.",
    stat: "7× faster",
    unit: "interview to spec",
  },
  {
    title: "Built the assessment itself",
    body: "A one-person pod shipping product, design and code.",
    stat: "1 person",
    unit: "doing a pod's work",
  },
];

const winTitle = "text-[15px] font-semibold leading-[1.35] text-gray-dark";
const winNumber = "font-serif font-medium leading-none text-gray-dark";

// A · Podium — 2nd · 1st · 3rd, each win standing on a block as tall as its
// place. On mobile the blocks drop away and it reads as a 1-2-3 list.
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
function WinsPodium() {
  return (
    <div className="-mb-5 flex flex-col gap-4 pb-5 sm:flex-row sm:items-end sm:gap-3 sm:pb-0">
      {[1, 2, 3].map((place) => {
        const p = PODIUM.find((x) => x.place === place)!;
        const w = WINS[place - 1];
        return (
          <div
            key={place}
            className={`flex min-w-0 flex-1 gap-3 sm:flex-col sm:gap-4 ${p.order}`}
          >
            <span className={`w-5 shrink-0 text-[24px] sm:hidden ${winNumber}`}>
              {place}
            </span>
            <div className="flex flex-col gap-1 sm:items-center sm:px-2 sm:text-center">
              <span className={winTitle}>{w.title}</span>
              <span className={small}>{w.body}</span>
            </div>
            <div
              className={`hidden items-center justify-center rounded-t-xl sm:flex ${p.height} ${p.block}`}
            >
              <span className={`text-[32px] ${winNumber}`}>{place}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// B · Ranked list — three plain rows split by hairlines, a big place number
// on the left. The quietest of the four.
function WinsList() {
  return (
    <div className="-my-1 flex flex-col divide-y divide-[#222222]/10">
      {WINS.map((w, i) => (
        <div key={w.title} className="flex items-center gap-5 py-4">
          <span className={`w-6 shrink-0 text-center text-[36px] ${winNumber}`}>
            {i + 1}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className={winTitle}>{w.title}</span>
            <span className={small}>{w.body}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// C · Featured — the top win gets a large yellow card; the other two sit
// stacked beside it as smaller white cards.
function WinsFeatured() {
  const [top, ...rest] = WINS;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="flex min-h-[220px] flex-col justify-between gap-6 rounded-xl bg-[#ffd96f] p-5">
        <span className="text-[12px] font-semibold leading-[1.5] text-gray-dark">
          Top win
        </span>
        <div className="flex flex-col gap-1.5">
          <span className="font-serif text-[28px] font-medium leading-[1.15] text-gray-dark">
            {top.title}
          </span>
          <span className="text-[14px] leading-[1.45] text-gray-dark">
            {top.body}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        {rest.map((w, i) => (
          <div
            key={w.title}
            className="flex flex-1 items-center gap-4 rounded-xl bg-white p-5"
          >
            <span className={`shrink-0 text-[28px] ${winNumber}`}>{i + 2}</span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className={winTitle}>{w.title}</span>
              <span className={small}>{w.body}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// D · Stats — no ranking: each win leads with its number, in three columns
// split by hairlines (the same pattern as "A few things we noticed").
function WinsStats() {
  return (
    <div className="grid grid-cols-1 gap-y-5 sm:grid-cols-3 sm:gap-x-6">
      {WINS.map((w, i) => (
        <div
          key={w.title}
          className={`flex flex-col ${
            i > 0
              ? "border-t border-[#222222]/10 pt-5 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0"
              : ""
          }`}
        >
          <span className={`text-[36px] ${winNumber}`}>{w.stat}</span>
          <span className="mt-1.5 text-[12px] font-semibold leading-[1.5] text-gray-extra-light">
            {w.unit}
          </span>
          <span className={`mt-3 ${winTitle}`}>{w.title}</span>
          <span className={`mt-0.5 ${small}`}>{w.body}</span>
        </div>
      ))}
    </div>
  );
}

// Temporary: four takes on the same three wins, with a switcher to compare.
const WINS_VARIANTS = [
  { id: "podium", label: "Podium", View: WinsPodium },
  { id: "list", label: "List", View: WinsList },
  { id: "featured", label: "Featured", View: WinsFeatured },
  { id: "stats", label: "Stats", View: WinsStats },
];

function ImpactVisual() {
  const [variant, setVariant] = useState("list");
  const { View } = WINS_VARIANTS.find((v) => v.id === variant)!;
  return (
    <div className={`${panel} flex flex-col gap-4 overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className={tileTitle}>Your top wins</span>
        <div className="flex items-center gap-1 rounded-full bg-[#222222]/5 p-1">
          {WINS_VARIANTS.map((v) => (
            <Button
              key={v.id}
              size="sm"
              variant={v.id === variant ? "white" : "ghost"}
              rounded="rounded-full"
              className={`!py-1.5 font-semibold ${v.id === variant ? "" : "!text-gray-light"}`}
              onClick={() => setVariant(v.id)}
            >
              {v.label}
            </Button>
          ))}
        </div>
      </div>
      <View />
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

// "Suggestions to improve": small white cards, three to a row, each a light-bulb
// badge and one suggestion.
function Suggestions({ items }: { items: string[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      <span className={tileTitle}>Suggestions to improve</span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {items.map((it) => (
          <div
            key={it}
            className="flex items-center gap-2.5 rounded-lg border border-gray-stroke bg-white px-3 py-4 shadow-[0px_1px_2px_rgba(16,24,40,0.06)]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F1E6] text-[#674D39]">
              <InlineIcon svg={lightBulbIcon} className="h-5 w-5" />
            </span>
            <span className="text-[14px] font-normal leading-[1.3] text-gray-light">
              {/* A lone sentence drops its full stop; two sentences keep theirs. */}
              {it.includes(". ") ? it : it.replace(/\.$/, "")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// A principle's score as a blue half-dial with the number inside: on the card
// and again at the top of its "Why this score" modal.
function PrincipleDial({
  score,
  size = 160,
}: {
  score: number;
  size?: number;
}) {
  // Everything scales off the card's 160px dial.
  const k = size / 160;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size / 2 }}
    >
      <ArcMeter
        score={score}
        size={size}
        thickness={12 * k}
        gap={4}
        corner={2}
        color={BLUE}
      />
      <div className="absolute inset-x-0 bottom-0 flex items-baseline justify-center gap-1">
        <span
          className="font-serif font-medium leading-none text-gray-dark"
          style={{ fontSize: 32 * k }}
        >
          {score}
        </span>
        <span className="text-[#767676]" style={{ fontSize: 14 * k }}>
          / 5
        </span>
      </div>
    </div>
  );
}

const WHY_MODAL_MS = 200;

// "Why this score" for one principle: the reasoning behind the number, opened
// from the link under the card's dial. Same shell as the scoring modal.
function WhyScoreModal({ p, onClose }: { p: Principle; onClose: () => void }) {
  // Entrance and exit: `shown` flips on a frame after mount so the transition
  // runs, and closing plays it backwards before the modal unmounts.
  const [shown, setShown] = useState(false);
  const close = useRef(() => {});
  close.current = () => {
    setShown(false);
    window.setTimeout(onClose, WHY_MODAL_MS);
  };

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    document.addEventListener("keydown", onKey);
    // Lock the page behind the modal. The html element reserves its
    // scrollbar gutter (index.css), so nothing shifts while it's locked.
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      root.style.overflow = prevOverflow;
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6 transition-opacity ease-out motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`}
      style={{ transitionDuration: `${WHY_MODAL_MS}ms` }}
      onClick={() => close.current()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Why this score: ${p.title}`}
        className={`flex max-h-full w-full max-w-[560px] flex-col overflow-auto overscroll-contain rounded-2xl bg-white transition-transform ease-out motion-reduce:transition-none ${shown ? "translate-y-0 scale-100" : "translate-y-3 scale-[0.97]"}`}
        style={{ transitionDuration: `${WHY_MODAL_MS}ms` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Full-bleed band: the principle and its mark top-left, close top-right,
            then the card's dial a size up. */}
        <div className="flex flex-col items-center gap-3 bg-gray-hover px-3 pb-10 pt-3">
          <div className="flex w-full items-start justify-between gap-4">
            <span className="flex min-w-0 items-center gap-2 pl-1 [&_svg]:text-gray-light">
              <PrincipleIcon id={p.id} size={18} />
              <span className="truncate text-[13px] font-medium leading-[1.45] text-gray-light">
                {p.title}
              </span>
            </span>
            <Button
              size="sm"
              variant="white"
              iconOnly
              aria-label="Close"
              onClick={() => close.current()}
            >
              <CloseIcon />
            </Button>
          </div>
          <PrincipleDial score={p.score} size={200} />
        </div>

        <div className="flex flex-col gap-5 p-6 sm:p-8">
          <h2 className={sectionTitle}>Why this score</h2>
          <ul className="flex list-disc flex-col gap-2 pl-[18px]">
            {p.why.map((it) => (
              <li
                key={it}
                className="text-[14px] leading-[1.45] text-gray-dark"
              >
                {it}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function PrincipleCard({ p }: { p: Principle }) {
  const [showWhy, setShowWhy] = useState(false);
  return (
    <section id={p.id} className={card}>
      <div className="flex flex-wrap items-start justify-between gap-8">
        <div className="flex min-w-0 flex-[999_1_400px] flex-col gap-3">
          {/* The principle's name, small, beside its mark. */}
          <span className="flex items-center gap-2 [&_svg]:text-gray-light">
            <PrincipleIcon id={p.id} size={18} />
            <span className="text-[15px] font-medium leading-[1.45] text-gray-light">
              {p.title}
            </span>
          </span>
          <h2 className={cardTitle}>{p.headline}</h2>
          <p className={`${sub} max-w-[560px]`}>{p.summary}</p>
        </div>
        {/* Score dial — sits directly on the card, like the scorecard's —
            with the link to the reasoning right under the number. */}
        <div className="flex shrink-0 flex-col items-center gap-2">
          <PrincipleDial score={p.score} />
          <button
            type="button"
            onClick={() => setShowWhy(true)}
            className="text-[14px] leading-[1.45] text-gray-dark underline decoration-dotted decoration-[1.5px] underline-offset-[3px] hover:text-gray-light"
          >
            Why this score
          </button>
        </div>
      </div>

      {VISUALS[p.id]}

      <Suggestions items={p.suggestions} />

      <CardFooter>
        <CardCta variant="outline" onClick={() => scrollToId(p.planTo)}>
          See my plan
        </CardCta>
      </CardFooter>
      {showWhy && <WhyScoreModal p={p} onClose={() => setShowWhy(false)} />}
    </section>
  );
}

// ── Plan ────────────────────────────────────────────────────────────────────
// The level the roadmap starts the person in.
const START_LEVEL = 3;

// All five Builder Program levels, in order. Each carries a line about the
// level (for levels below START_LEVEL, why the person tested out of it), a
// preview of its sessions.
// Sample data.
type PlanLevel = {
  n: number;
  title: string;
  expect: string;
  sessions: { title: string; body: string }[];
};

const PLAN_LEVELS: PlanLevel[] = [
  {
    n: 1,
    title: "AI Foundations",
    expect:
      "AI is already your first move on new work, and your briefs are among the clearest we've seen.",
    sessions: [
      {
        title: "How AI Actually Works",
        body: "What a model is good at, where it guesses, and how to tell the difference in your own work.",
      },
      {
        title: "Write a Brief AI Can Run With",
        body: "Goal, audience, context and examples: the four things you already put in most requests.",
      },
      {
        title: "Make AI Your First Move",
        body: "Reaching for AI at the start of a task instead of after the first draft.",
      },
      {
        title: "Check the Work Before It Ships",
        body: "A quick read for wrong facts, made-up sources and anything that doesn't sound like you.",
      },
    ],
  },
  {
    n: 2,
    title: "10x Your Impact with AI",
    expect:
      "Seven reusable systems built and five still running. You already work this way.",
    sessions: [
      {
        title: "Turn a Repeat Task into a System",
        body: "Spotting the work you do every week and saving the setup so you never start from zero.",
      },
      {
        title: "Give AI Your Context",
        body: "Saved instructions, files and examples, so every request starts with what you already know.",
      },
      {
        title: "Connect Your Tools",
        body: "Bringing your docs, notes and messages to AI instead of pasting them in by hand.",
      },
      {
        title: "Ship Your First Agent Team",
        body: "A few small helpers that pass work to each other, like your interview-to-PRD intake.",
      },
    ],
  },
  {
    n: 3,
    title: "Build Complex Agentic Workflows",
    expect:
      "Your systems run, but nothing checks them. Here you chain tools into full workflows with review and privacy steps built in, so what ships is work you'd sign.",
    sessions: [
      {
        title: "Map a Workflow End to End",
        body: "Your interview intake already starts most specs. Here you draw every step from call to PRD and pick where AI owns it.",
      },
      {
        title: "Build Review into the Workflow",
        body: "Drafts to John often ship on a first pass. A review step in the workflow catches the wrong assumption before he does.",
      },
      {
        title: "Handle Sensitive Data by Default",
        body: "Customer interview details go in unstripped today. You add an anonymizing step so they never reach the model.",
      },
      {
        title: "Fix or Retire What's Gone Quiet",
        body: "Two of your seven systems stopped running without a decision. You set up a check that tells you when one drifts.",
      },
    ],
  },
  {
    n: 4,
    title: "Create Autonomous Agents",
    expect:
      "Today your agents assist. In this level they own a whole outcome on a schedule, and your job shifts from doing the work to approving it.",
    sessions: [
      {
        title: "Hand Off an Outcome, Not a Task",
        body: "The monthly product update is the first one to go: the agent gathers, drafts and sends it to you for sign-off.",
      },
      {
        title: "Put Your Agents on a Schedule",
        body: "Work that starts without you asking, like a status update waiting in your drafts every Friday.",
      },
      {
        title: "Add Approval Gates",
        body: "A couple of your agents can change things with no review. Anything that posts to Slack or Notion asks first.",
      },
      {
        title: "Spend the Time You Get Back",
        body: "Naming what each agent lets you stop doing, so the hours go to the work you said matters most.",
      },
    ],
  },
  {
    n: 5,
    title: "Build Your Agent Workforce",
    expect:
      "Take what works in product and extend it to the parts of your job AI hasn't touched: metrics, people and hiring. Several agents, one system you oversee.",
    sessions: [
      {
        title: "Design Your Agent Org Chart",
        body: "Which agent owns what, who it reports to, and where you stay in the loop.",
      },
      {
        title: "Take AI Outside Your Lane",
        body: "Nearly all your new uses sit inside product work. You start with a weekly metrics pulse and 1:1 prep.",
      },
      {
        title: "Give Your Agents a Shared Brain",
        body: "One place for goals, decisions and context, so every agent reads the same roadmap you do.",
      },
      {
        title: "Measure Your Agents' Work",
        body: "A scorecard for each agent's output, so you know what to trust and what still needs your eyes.",
      },
      {
        title: "Demo Day",
        body: "You show the system running and what it has taken off your plate.",
      },
    ],
  },
];

const SKY = "#3889CB";

// How a level's lessons are shown when it's open. "list" is the one being
// tried: every lesson as a row, a numbered box with its title beside it. "cards" is
// the earlier design: four thumbnail cards, a carousel below lg.
const LESSON_LAYOUT = "list" as "list" | "cards";

// How many lessons the cards layout previews; the rest are counted in a note.
const SESSION_PREVIEW = 4;
// Bar widths for the session thumbnails, so they don't all look the same.
const THUMB_BARS: [string, string][] = [
  ["52%", "80%"],
  ["42%", "74%"],
  ["47%", "70%"],
  ["54%", "76%"],
];

type Lesson = PlanLevel["sessions"][number];

// Lessons as a numbered list, one per row: the number in a small gray box and
// the title beside it. Titles only; the line about each lesson stays with the
// cards layout.
function LessonList({ level, lessons }: { level: number; lessons: Lesson[] }) {
  return (
    <ol className="flex flex-col gap-2.5">
      {lessons.map((s, i) => (
        <li key={s.title} className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex h-7 w-10 shrink-0 items-center justify-center rounded-md bg-gray-hover text-[13px] tabular-nums font-semibold leading-none text-gray-extra-light"
          >
            {level}.{i + 1}
          </span>
          <span className="min-w-0 text-[15px] font-medium leading-[1.35] text-gray-light">
            {s.title}
          </span>
        </li>
      ))}
    </ol>
  );
}

// Lessons as thumbnail cards: the first four, with a note for any more. On
// mobile they scroll sideways, with the next one peeking in; from lg up they
// sit four across.
function LessonCards({ lessons }: { lessons: Lesson[] }) {
  const shown = lessons.slice(0, SESSION_PREVIEW);
  const extra = lessons.length - shown.length;
  return (
    <>
      <div className="flex gap-x-4 gap-y-6 overflow-x-auto pr-6 [scrollbar-width:none] sm:pr-12 lg:grid lg:grid-cols-4 lg:overflow-visible lg:pr-0 [&::-webkit-scrollbar]:hidden">
        {shown.map((s, i) => {
          const [top, bottom] = THUMB_BARS[i % THUMB_BARS.length];
          return (
            <div
              key={s.title}
              className="flex w-[78%] min-w-0 shrink-0 flex-col gap-1 sm:w-[44%] lg:w-auto"
            >
              <div
                aria-hidden
                className="mb-2 flex h-[88px] flex-col justify-center gap-2 rounded-xl bg-[#FFF1D6] px-4"
              >
                <span
                  className="h-1.5 rounded-full bg-[#FFD96F]"
                  style={{ width: top }}
                />
                <span
                  className="h-1.5 rounded-full bg-white"
                  style={{ width: bottom }}
                />
              </div>
              <span className={eyebrow}>Lesson {i + 1}</span>
              <span className={tileTitle}>{s.title}</span>
              <span className={small}>{s.body}</span>
            </div>
          );
        })}
      </div>
      {extra > 0 && (
        <span className={small}>
          + {extra} more {extra === 1 ? "lesson" : "lessons"}
        </span>
      )}
    </>
  );
}

// One stop on the roadmap timeline: the level's name and a line about it,
// and, when opened, its lessons and a button to start the level.
// Every level reads the same; only the node and the tag say where they stand.
function PlanStop({ level, last }: { level: PlanLevel; last: boolean }) {
  const tested = level.n < START_LEVEL;
  const start = level.n === START_LEVEL;
  // Only the level the person starts in is open to begin with.
  const [open, setOpen] = useState(start);
  return (
    <li
      id={`level-${level.n}`}
      className="grid scroll-mt-[var(--section-offset,94px)] grid-cols-[32px_minmax(0,1fr)] gap-x-4 sm:gap-x-5"
    >
      {/* Rail: the node, and the line running down to the next one. */}
      <div className="relative flex justify-center">
        {!last && (
          <span
            aria-hidden
            className="absolute bottom-1 top-9 w-px bg-gray-stroke"
          />
        )}
        {tested ? (
          <span className="flex h-8 w-8 items-center justify-center">
            <CheckBadge size={26} />
          </span>
        ) : (
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full text-[14px] font-semibold leading-none ${
              start
                ? "text-white shadow-[0_0_0_4px_rgba(56,137,203,0.18)]"
                : "border border-gray-stroke bg-white text-gray-light"
            }`}
            style={start ? { background: SKY } : undefined}
          >
            {level.n}
          </span>
        )}
      </div>

      <div className={`flex flex-col pt-1 ${last ? "" : "pb-10"}`}>
        <div
          className="group flex cursor-pointer items-start justify-between gap-4"
          onClick={() => setOpen((o) => !o)}
        >
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={eyebrow}>Level {level.n}</span>
              {tested && (
                <Tag tone="gray" className="!py-0 !text-gray-extra-light">
                  Tested out
                </Tag>
              )}
              {start && <Tag className="!py-0">Start here</Tag>}
            </div>
            <h3
              className={`font-serif text-[28px] font-medium leading-[1.2] ${tested ? "text-gray-extra-light" : "text-gray-dark"}`}
            >
              {level.title}
            </h3>
            <p className={`${sub} max-w-[620px]`}>{level.expect}</p>
          </div>
          {/* The whole header toggles; the button's own click bubbles up to
              it, so keyboard and screen-reader users get the same control. */}
          <Button
            size="md"
            variant="ghost"
            iconOnly
            className="shrink-0 group-hover:bg-gray-hover"
            aria-expanded={open}
            aria-controls={`level-${level.n}-sessions`}
            aria-label={`${open ? "Hide" : "Show"} Level ${level.n} lessons`}
          >
            <InlineIcon
              svg={chevronDownIcon}
              className={`h-5 w-5 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
            />
          </Button>
        </div>

        {/* The collapsible part. The row animates between 0fr and 1fr, so it
            opens to whatever height the lessons need. With the cards layout
            it runs out through the card's right padding below lg, so the
            carousel reaches the card's edge. */}
        <div
          id={`level-${level.n}-sessions`}
          aria-hidden={!open}
          className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${LESSON_LAYOUT === "cards" ? "-mr-6 sm:-mr-12 lg:mr-0" : ""} ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="flex flex-col gap-4 pt-6">
              {LESSON_LAYOUT === "list" ? (
                <LessonList level={level.n} lessons={level.sessions} />
              ) : (
                <>
                  <span className={tileTitle}>
                    A preview of what to expect:
                  </span>
                  <LessonCards lessons={level.sessions} />
                </>
              )}

              <div className="mt-2">
                <CardCta variant={start ? "dark" : "outline"}>
                  Start level {level.n}
                </CardCta>
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

// The builds as one grid of library cards. The last row fades out to white
// under an "And more!" badge, so the list reads as going on.
function BuildCards({ items }: { items: Item[] }) {
  // Entrance, replayed each time the grid scrolls into view: the cards fade
  // and rise in one after another, left to right, row by row. It resets out
  // of sight once the grid has left the screen.
  const grid = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setEntered(false);
        else if (entry.intersectionRatio >= 0.1) setEntered(true);
      },
      { threshold: [0, 0.1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      {/* The grid is pulled up past the card's bottom edge, which cuts the
          last row off partway through. */}
      <div ref={grid} className="relative overflow-hidden">
        <div className="-mb-[84px] grid grid-cols-1 gap-x-5 gap-y-8 min-[520px]:grid-cols-2 lg:grid-cols-4">
          {items.map((it, i) => (
            <div
              key={it.title}
              className={
                entered
                  ? "transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:transition-none"
                  : ""
              }
              style={{
                // Each card starts 50ms after the one before it.
                transitionDelay: entered ? `${i * 50}ms` : "0ms",
                opacity: entered ? 1 : 0,
                transform: entered ? "none" : "translateY(16px)",
              }}
            >
              <ContentCard item={it} />
            </div>
          ))}
        </div>
        {/* The fade over the bottom of the last row, at 85% strength, and
            the badge floating on it. */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[100px] bg-gradient-to-b from-white/0 via-white/85 via-55% to-white opacity-[0.85]"
        />
        <div className="absolute inset-x-0 bottom-0 flex justify-center pb-8">
          <span className="rounded-full bg-gray-hover/80 px-4 py-2 text-[15px] font-medium leading-[1.2] text-gray-light backdrop-blur-md">
            And more!
          </span>
        </div>
      </div>
    </>
  );
}

// ── "What you'll walk away with": ways to show the builds as a plan ─────────
// Temporary: a switcher to compare structures that read as a roadmap, not a
// content library. Pick one and delete the rest. The level and week each build
// lands in are made up here, by spreading the builds evenly in order.

// A build's picture. Skills have no picture of their own, so they get a soft
// yellow block.
function BuildThumb({ item, className }: { item: Item; className: string }) {
  return (
    <div
      className={`shrink-0 overflow-hidden border border-gray-stroke bg-[#FFF1D6] ${className}`}
    >
      {item.collection !== "Skills" && (
        <img src={item.image} alt="" className="h-full w-full object-cover" />
      )}
    </div>
  );
}

// The levels still ahead, each with its share of the builds, in order.
function buildsByLevel(items: Item[]) {
  const levels = PLAN_LEVELS.filter((l) => l.n >= START_LEVEL);
  const per = Math.ceil(items.length / levels.length);
  return levels.map((level, i) => ({
    level,
    items: items.slice(i * per, (i + 1) * per),
  }));
}

// A · Next, later — a two-bucket roadmap board. "Next" is this level's
// builds, with pictures; "Later" is everything in the levels after it.
function PlanBoard({ items }: { items: Item[] }) {
  const [next, ...rest] = buildsByLevel(items);
  const later = rest.flatMap((g) => g.items);
  const laterLevels = rest.map((g) => g.level.n);
  const cols = [
    {
      label: "Next",
      note: `Level ${next.level.n} · ${next.level.title}`,
      list: next.items,
    },
    {
      label: "Later",
      note:
        laterLevels.length > 1
          ? `Levels ${laterLevels[0]} to ${laterLevels[laterLevels.length - 1]}`
          : `Level ${laterLevels[0]}`,
      list: later,
    },
  ];
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {cols.map(({ label, note, list }, c) => (
        <div
          key={label}
          className={`flex flex-col gap-4 rounded-2xl p-5 ${
            c === 0
              ? "border border-gray-stroke bg-white shadow-[0px_2px_8px_rgba(16,24,40,0.06)]"
              : "bg-gray-hover"
          }`}
        >
          <div className="flex flex-col gap-0.5">
            <span className="font-serif text-[22px] font-medium leading-[1.2] text-gray-dark">
              {label}
            </span>
            <span className={small}>{note}</span>
          </div>
          <ul className="flex flex-col gap-3">
            {list.map((it) => (
              <li key={it.title} className="flex items-center gap-3">
                {c === 0 ? (
                  <BuildThumb
                    item={it}
                    className="h-[40px] w-[76px] rounded-md"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="h-[18px] w-[18px] shrink-0 rounded-full border border-dashed border-[#949494]"
                  />
                )}
                <span
                  className={`min-w-0 text-[14px] font-medium leading-[1.35] ${c === 0 ? "text-gray-dark" : "text-gray-light"}`}
                >
                  {it.title}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

// D · Milestones — three checkpoints on one line, in a row that scrolls
// sideways through the card's side padding. Each level is a fixed-width
// column: the level, and its builds as a checklist.
function PlanMilestones({ items }: { items: Item[] }) {
  const cols = buildsByLevel(items);
  return (
    <div className="relative -mx-6 sm:-mx-12">
      {/* The vertical padding keeps the active checkpoint's halo from being
          clipped by the scroll container. */}
      <div className="-my-2 flex overflow-x-auto px-6 py-2 [scrollbar-width:none] sm:px-12 [&::-webkit-scrollbar]:hidden">
        {cols.map(({ level, items: list }, c) => (
          <div
            key={level.n}
            className="flex w-[82%] shrink-0 flex-col gap-4 sm:w-[400px]"
          >
            {/* The checkpoint, and the line on to the next one. */}
            <div className="flex items-center">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold leading-none ${
                  c === 0
                    ? "text-white shadow-[0_0_0_4px_rgba(56,137,203,0.18)]"
                    : "border border-gray-stroke bg-white text-gray-light"
                }`}
                style={c === 0 ? { background: SKY } : undefined}
              >
                {level.n}
              </span>
              <span
                aria-hidden
                // Runs from the circle (or the active one's halo) to the next.
                className={`h-px flex-1 bg-gray-stroke ${c === 0 ? "ml-1" : ""} ${c === cols.length - 1 ? "invisible" : ""}`}
              />
            </div>
            <div className="flex flex-col gap-1 pr-8">
              <span
                className={eyebrow}
                style={c === 0 ? { color: SKY } : undefined}
              >
                Level {level.n}
              </span>
              <span className="font-serif text-[20px] font-medium leading-[1.25] text-gray-dark">
                {level.title}
              </span>
            </div>
            <ul className="flex flex-col gap-2.5 pr-8">
              {list.map((it) => (
                <li key={it.title} className="flex items-start gap-2.5">
                  <span
                    aria-hidden
                    className="mt-px h-[18px] w-[18px] shrink-0 rounded-full border border-dashed border-[#949494]"
                  />
                  <span className="text-[14px] leading-[1.35] text-gray-light">
                    {it.title}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {/* A soft white fade at each edge, over the card's side padding. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-white to-white/0 sm:w-12"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white to-white/0 sm:w-12"
      />
    </div>
  );
}

// F · Timeline — one vertical rail. Each level is a checkpoint on it, and its
// builds hang off the rail underneath as small stops.
function PlanTimeline({ items }: { items: Item[] }) {
  const groups = buildsByLevel(items);
  return (
    <ol className="relative flex flex-col">
      <span
        aria-hidden
        className="absolute bottom-5 left-[15px] top-4 w-px bg-gray-stroke"
      />
      {groups.map(({ level, items: list }, g) => (
        <li key={level.n} className="flex flex-col">
          <div
            className={`relative flex items-center gap-4 ${g === 0 ? "" : "pt-7"}`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold leading-none ${
                g === 0
                  ? "text-white"
                  : "border border-gray-stroke bg-white text-gray-light"
              }`}
              style={g === 0 ? { background: SKY } : undefined}
            >
              {level.n}
            </span>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="text-[20px] font-semibold leading-[1.25] text-gray-dark">
                {level.title}
              </span>
              {g === 0 && <Tag className="!py-0">You're here</Tag>}
            </div>
          </div>
          <ul className="flex flex-col">
            {list.map((it) => (
              <li
                key={it.title}
                className="relative flex items-center gap-4 pt-3.5"
              >
                <span className="flex w-8 shrink-0 justify-center">
                  <span
                    aria-hidden
                    className="h-[9px] w-[9px] rounded-full border border-[#B8B8B8] bg-white"
                  />
                </span>
                <BuildThumb
                  item={it}
                  className="h-[40px] w-[76px] rounded-md"
                />
                <div className="flex min-w-0 flex-col">
                  <span className="text-[15px] font-medium leading-[1.35] text-gray-dark">
                    {it.title}
                  </span>
                  <span className={small}>{it.useCase}</span>
                </div>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

// G · Next + later, as lists — the same two buckets, without a lead build.
// "Next" is the first eight builds as two columns of small rows with
// pictures; "Later" is everything after, as a plain two-column list.
const NEXT_LIST_COUNT = 8;
function PlanNextLaterList({ items }: { items: Item[] }) {
  const levels = PLAN_LEVELS.filter((l) => l.n >= START_LEVEL);
  const next = { level: levels[0], items: items.slice(0, NEXT_LIST_COUNT) };
  const later = items.slice(NEXT_LIST_COUNT);
  const laterLevels = levels.slice(1).map((l) => l.n);
  const heading =
    "text-[14px] font-medium leading-[1.45] text-gray-extra-light";
  // Split down the middle so each column reads top to bottom.
  const half = Math.ceil(next.items.length / 2);
  const columns = [next.items.slice(0, half), next.items.slice(half)];
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-5">
        <p className="-mt-4 mb-2 text-[15px] leading-[1.45] text-gray-light">
          Here's what you'll build next, in Level {next.level.n}:{" "}
          {next.level.title}.
        </p>
        <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
          {columns.map((col, c) => (
            <ul
              key={c}
              className={`flex flex-col divide-y divide-gray-stroke [&>li:last-child]:pb-0 ${
                c === 0
                  ? "[&>li:first-child]:pt-0"
                  : "max-lg:border-t max-lg:border-gray-stroke lg:[&>li:first-child]:pt-0"
              }`}
            >
              {col.map((it) => (
                <li key={it.title} className="flex items-center gap-4 py-3.5">
                  <BuildThumb
                    item={it}
                    className="h-[50px] w-[96px] rounded-md"
                  />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-[14px] font-semibold leading-[1.35] text-gray-dark">
                      {it.title}
                    </span>
                    <span className={small}>{it.useCase}</span>
                  </div>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      {later.length > 0 && (
        <div className="flex flex-col gap-4 rounded-2xl bg-gray-hover p-5">
          <span className={heading}>
            Later ·{" "}
            {laterLevels.length > 1
              ? `Levels ${laterLevels[0]} to ${laterLevels[laterLevels.length - 1]}`
              : `Level ${laterLevels[0]}`}
          </span>
          <ul className="grid grid-cols-1 gap-x-10 gap-y-3 sm:grid-cols-2">
            {later.map((it) => (
              <li key={it.title} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-px h-[18px] w-[18px] shrink-0 rounded-full border border-dashed border-[#949494]"
                />
                <span className="min-w-0 text-[14px] font-medium leading-[1.35] text-gray-light">
                  {it.title}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// H · Itinerary — an agenda. When it happens on the left (now, next, later
// and the level), what you build on the right.
function PlanItinerary({ items }: { items: Item[] }) {
  const groups = buildsByLevel(items);
  const labels = ["Now", "Next", "Later"];
  return (
    <div className="flex flex-col divide-y divide-gray-stroke border-t border-gray-stroke">
      {groups.map(({ level, items: list }, g) => (
        <div
          key={level.n}
          className="grid grid-cols-1 gap-x-10 gap-y-4 py-6 last:pb-0 lg:grid-cols-[220px_minmax(0,1fr)]"
        >
          <div className="flex flex-col gap-1">
            <span className="font-serif text-[22px] font-medium leading-[1.2] text-gray-dark">
              {labels[g] ?? "Later"}
            </span>
            <span className={small}>
              Level {level.n} · {level.title}
            </span>
          </div>
          <ul className="flex flex-col gap-3">
            {list.map((it) => (
              <li
                key={it.title}
                className="flex items-baseline justify-between gap-6"
              >
                <span
                  className={`min-w-0 text-[15px] font-medium leading-[1.35] ${g === 0 ? "text-gray-dark" : "text-gray-light"}`}
                >
                  {it.title}
                </span>
                <span className="hidden shrink-0 text-[13px] leading-[1.45] text-gray-extra-light sm:block">
                  {it.useCase}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

// I · Next, then later — the queue and the board together. "Next" leads with
// one large build and lists the rest of this level beside it, with pictures;
// "Later" is everything after, as a plain two-column list.
function PlanNextLater({ items }: { items: Item[] }) {
  const [next, ...rest] = buildsByLevel(items);
  const [first, ...queue] = next.items;
  const later = rest.flatMap((g) => g.items);
  const laterLevels = rest.map((g) => g.level.n);
  const heading =
    "text-[14px] font-medium leading-[1.45] text-gray-extra-light";
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-5">
        <p className="-mt-4 mb-2 text-[15px] leading-[1.45] text-gray-light">
          Here's what you'll build next, in Level {next.level.n}:{" "}
          {next.level.title}.
        </p>
        <div className="grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <BuildThumb
              item={first}
              className="aspect-[120/63] w-full rounded-xl"
            />
            <div className="flex flex-col gap-1.5">
              <span className="font-serif text-[24px] font-medium leading-[1.2] text-gray-dark">
                {first.title}
              </span>
              <span className="text-[14px] leading-[1.45] text-gray-light">
                {first.description}
              </span>
            </div>
          </div>
          <ul className="flex flex-col divide-y divide-gray-stroke [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
            {queue.map((it) => (
              <li key={it.title} className="flex items-center gap-4 py-3.5">
                <BuildThumb
                  item={it}
                  className="h-[50px] w-[96px] rounded-md"
                />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-[14px] font-semibold leading-[1.35] text-gray-dark">
                    {it.title}
                  </span>
                  <span className={small}>{it.useCase}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {later.length > 0 && (
        <div className="flex flex-col gap-4 rounded-2xl bg-gray-hover p-5">
          <span className={heading}>
            Later ·{" "}
            {laterLevels.length > 1
              ? `Levels ${laterLevels[0]} to ${laterLevels[laterLevels.length - 1]}`
              : `Level ${laterLevels[0]}`}
          </span>
          <ul className="grid grid-cols-1 gap-x-10 gap-y-3 sm:grid-cols-2">
            {later.map((it) => (
              <li key={it.title} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-px h-[18px] w-[18px] shrink-0 rounded-full border border-dashed border-[#949494]"
                />
                <span className="min-w-0 text-[14px] font-medium leading-[1.35] text-gray-light">
                  {it.title}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ── Use-case layouts for the builds section ─────────────────────────────────
// No thumbnails: each build is framed as an application picked for this
// person, tied to something their results said, with a handful of top picks
// set apart from a longer list of others. Sample data: the picks, reasons,
// levels and hours are made up, written to agree with the work map above.
type UseCase = {
  item: Item;
  area: string;
  why: string;
  level: number;
  hours: string;
};

// What the results said, and the builds that answer it. The first build in
// each group is its top pick. [title, level, hours a week it could give back]
const USE_CASE_GROUPS: {
  area: string;
  told: string;
  why: string;
  picks: [string, number, string][];
}[] = [
  {
    area: "Prioritization and roadmap",
    told: "You spend a lot of time on prioritization, and AI has barely touched it.",
    why: "Prioritization takes a lot of your time, and AI has barely touched it.",
    picks: [
      ["Create an agent that helps you think through decisions", 3, "3 hrs"],
      ["Build an agent that finds where work gets stuck", 4, "1 hr"],
    ],
  },
  {
    area: "Data analysis and metrics",
    told: "Your weekly metrics review hasn't used AI at all.",
    why: "Your weekly metrics review hasn't used AI at all.",
    picks: [
      ["Automate your recurring reports", 3, "2 hrs"],
      ["Automate your A/B test readouts", 3, "1 hr"],
    ],
  },
  {
    area: "Customer interviews",
    told: "You use AI on interview transcripts, but one call at a time.",
    why: "You use AI on transcripts, but one call at a time and with customer details left in.",
    picks: [
      ["Build a customer interview analyzer", 3, "2 hrs"],
      ["Automate the user interview process", 4, "1 hr"],
      ["Build a feedback theme tracker", 4, "1 hr"],
    ],
  },
  {
    area: "Status updates",
    told: "Status updates still take the hours you said you wanted back.",
    why: "Status updates still take the hours you said you wanted back.",
    picks: [
      ["Design your AI chief of staff", 5, "2 hrs"],
      ["Build a 1:1 prep assistant", 3, "1 hr"],
    ],
  },
];

// Further builds that fit the role, without a specific finding behind them.
const USE_CASE_OTHERS: [string, number, string, string][] = [
  ["Build a one-page launch page for a new feature", 3, "1 hr", "Launches"],
  ["Automate support ticket triage", 4, "1 hr", "Support"],
  ["Automate interview debrief summaries", 4, "30 min", "Hiring"],
  ["Create interview scorecards for every role", 4, "30 min", "Hiring"],
  ["Build a new hire onboarding assistant", 5, "30 min", "Onboarding"],
];

const USE_CASES = (() => {
  const make = (
    [title, level, hours]: [string, number, string],
    area: string,
    why: string,
  ): UseCase[] => {
    const item = ITEMS.find((it) => it.title === title);
    return item ? [{ item, area, why, level, hours }] : [];
  };
  const groups = USE_CASE_GROUPS.map((g) => ({
    ...g,
    cases: g.picks.flatMap((p) => make(p, g.area, g.why)),
  })).filter((g) => g.cases.length > 0);
  // One top pick per finding, for the three findings that matter most.
  const top = groups.slice(0, 3).map((g) => g.cases[0]);
  const others = [
    ...groups.flatMap((g) => g.cases).filter((c) => !top.includes(c)),
    ...USE_CASE_OTHERS.flatMap(([title, level, hours, area]) =>
      make([title, level, hours], area, ""),
    ),
  ];
  return { groups, top, others };
})();

const useCaseSub = "-mt-4 mb-2 text-[15px] leading-[1.45] text-gray-light";
const useCaseLabel =
  "text-[14px] font-medium leading-[1.45] text-gray-extra-light";
const areaChip =
  "self-start rounded-full bg-[#e2ecfb] px-2.5 py-1 text-[12px] font-medium leading-[1.3] text-[#2c42a1]";

// 1 · Top picks — five cards, each tagged with the level it's built in: a
// row of two, then a row of three. Everything else is a list of empty circles.
const SHOW_LEAD_PICKS = false;

function UseCasesTopPicks(_props: { items: Item[] }) {
  const { groups, others } = USE_CASES;
  // The top pick for each finding, then the next best, up to five.
  const firsts = groups.map((g) => g.cases[0]);
  const all = [
    ...firsts,
    ...groups.flatMap((g) => g.cases).filter((c) => !firsts.includes(c)),
  ];
  // The row of two is hidden for now; the row of three takes the top picks.
  const lead = SHOW_LEAD_PICKS ? all.slice(0, 2) : [];
  const next = all.slice(lead.length, lead.length + 3);
  const rest = others.filter((c) => !lead.includes(c) && !next.includes(c));
  // One six-column grid, so the gap between rows equals the gap between
  // cards: the first two cards span three columns, the next three span two.
  // Each card is a link down to the level the person starts in, in "Your
  // program".
  const card = (c: UseCase, span: string) => (
    <li key={c.item.title} className={`flex ${span}`}>
      <a
        href={`#level-${START_LEVEL}`}
        onClick={(e) => {
          e.preventDefault();
          scrollToId(`level-${START_LEVEL}`);
        }}
        className="flex flex-1 flex-col gap-4 rounded-2xl border border-gray-stroke p-5 transition-colors duration-150 hover:border-[#c4c4c4] hover:bg-gray-hover/50"
      >
        <div className="flex flex-col gap-1.5">
          <span className="font-serif text-[22px] font-medium leading-[1.2] text-gray-dark">
            {c.item.title}
          </span>
          <span className="text-[14px] leading-[1.45] text-gray-light">
            {c.item.description}
          </span>
        </div>
        <span className={`mt-auto ${areaChip}`}>
          Covered in Level {c.level}
        </span>
      </a>
    </li>
  );
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-5">
        <p className={useCaseSub}>
          The applications we'd build first, based on what you told us about
          your work.
        </p>
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-6">
          {lead.map((c) => card(c, "lg:col-span-3"))}
          {next.map((c) => card(c, "lg:col-span-2"))}
        </ul>
      </div>
      <div className="flex flex-col gap-4 rounded-2xl bg-gray-hover p-5">
        <span className={useCaseLabel}>More that fit your work</span>
        <ul className="grid grid-cols-1 gap-x-10 gap-y-3 sm:grid-cols-2">
          {rest.map((c) => (
            <li key={c.item.title} className="flex items-start gap-3">
              <span
                aria-hidden
                className="mt-px h-[18px] w-[18px] shrink-0 rounded-full border border-dashed border-[#949494]"
              />
              <span className="min-w-0 text-[14px] font-medium leading-[1.35] text-gray-light">
                {c.item.title}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// 2 · From your answers — four layouts of one idea: each thing the results
// said, paired with the builds that answer it. The builds with no finding
// behind them are left out.
const answersSub = "Each of these comes from something in your results.";

// 2a · Rows — the finding as a large statement on the left; on the right
// the builds suggested for it, as checkbox rows like the to-do list.
function AnswersRows(_props: { items: Item[] }) {
  const { groups } = USE_CASES;
  return (
    <div className="flex flex-col">
      <ul className="flex flex-col divide-y divide-gray-stroke border-t border-gray-stroke [&>li:last-child]:pb-0">
        {groups.map((g) => (
          <li
            key={g.area}
            className="grid grid-cols-1 gap-x-12 gap-y-5 py-7 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)]"
          >
            <span className="font-serif text-[26px] font-medium leading-[1.25] text-gray-dark">
              {g.told}
            </span>
            <ul className="flex flex-col divide-y divide-gray-stroke [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
              {g.cases.map((c) => (
                <li
                  key={c.item.title}
                  className="flex items-start gap-3.5 py-3.5"
                >
                  <span
                    aria-hidden
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded-[5px] border-[1.5px] border-[#c4c4c4]"
                  />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
                      {c.item.title}
                    </span>
                    <span className="text-[14px] leading-[1.45] text-gray-light">
                      {c.item.description}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

// 2b · Cards — one card per finding, two across: the finding on top, its
// builds under a hairline with the top pick spelled out.
function AnswersCards(_props: { items: Item[] }) {
  const { groups } = USE_CASES;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-5">
        <p className={useCaseSub}>{answersSub}</p>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {groups.map((g) => {
            const [first, ...more] = g.cases;
            return (
              <li
                key={g.area}
                className="flex flex-col gap-5 rounded-2xl border border-gray-stroke p-6"
              >
                <div className="flex flex-col gap-2.5">
                  <span className={areaChip}>{g.area}</span>
                  <span className="font-serif text-[20px] font-medium leading-[1.3] text-gray-dark">
                    {g.told}
                  </span>
                </div>
                <div className="mt-auto flex flex-col gap-3 border-t border-gray-stroke pt-5">
                  <span className={eyebrow}>What we'd build</span>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
                      {first.item.title}
                    </span>
                    <span className="text-[14px] leading-[1.45] text-gray-light">
                      {first.item.description}
                    </span>
                  </div>
                  {more.map((c) => (
                    <span
                      key={c.item.title}
                      className="text-[14px] font-medium leading-[1.35] text-gray-light"
                    >
                      {c.item.title}
                    </span>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

// 2c · Pick a finding — the findings are a list on the left; choosing one
// shows its builds in the panel on the right.
function AnswersTabs(_props: { items: Item[] }) {
  const { groups } = USE_CASES;
  const [active, setActive] = useState(0);
  const g = groups[Math.min(active, groups.length - 1)];
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-5">
        <p className={useCaseSub}>
          {answersSub} Pick one to see what we'd build for it.
        </p>
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)]">
          <div
            role="tablist"
            aria-orientation="vertical"
            className="flex flex-col gap-1"
          >
            {groups.map((x, i) => (
              <button
                key={x.area}
                type="button"
                role="tab"
                aria-selected={i === active}
                onClick={() => setActive(i)}
                className={`flex cursor-pointer flex-col gap-1 rounded-xl px-4 py-3.5 text-left transition-colors duration-150 ${
                  i === active ? "bg-gray-hover" : "hover:bg-gray-hover/60"
                }`}
              >
                <span
                  className={`text-[12px] font-semibold leading-[1.5] ${i === active ? "text-[#2c42a1]" : "text-[#767676]"}`}
                >
                  {x.area}
                </span>
                <span
                  className={`text-[15px] font-medium leading-[1.4] ${i === active ? "text-gray-dark" : "text-gray-light"}`}
                >
                  {x.told}
                </span>
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            className="flex flex-col gap-5 rounded-2xl border border-gray-stroke p-6"
          >
            <span className={eyebrow}>What we'd build</span>
            <ul className="flex flex-col gap-5">
              {g.cases.map((c, i) => (
                <li key={c.item.title} className="flex flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      className={
                        i === 0
                          ? "font-serif text-[22px] font-medium leading-[1.2] text-gray-dark"
                          : "text-[15px] font-semibold leading-[1.35] text-gray-dark"
                      }
                    >
                      {c.item.title}
                    </span>
                  </span>
                  <span className="text-[14px] leading-[1.45] text-gray-light">
                    {c.item.description}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// 2d · Quotes — one column. Each finding is a pull quote on a blue rule,
// with its builds set side by side underneath.
function AnswersQuotes(_props: { items: Item[] }) {
  const { groups } = USE_CASES;
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-9">
        <p className={useCaseSub}>{answersSub}</p>
        {groups.map((g) => (
          <div
            key={g.area}
            className="flex flex-col gap-5 border-l-2 border-[#2c42a1] pl-5 sm:pl-6"
          >
            <div className="flex flex-col gap-1.5">
              <span className={eyebrow}>{g.area}</span>
              <span className="font-serif text-[22px] font-medium leading-[1.3] text-gray-dark">
                {g.told}
              </span>
            </div>
            <ul className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-3">
              {g.cases.map((c) => (
                <li key={c.item.title} className="flex flex-col gap-1">
                  <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
                    {c.item.title}
                  </span>
                  <span className="text-[13px] leading-[1.45] text-gray-light">
                    {c.item.description}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

// 2e · To-do list — the simplest version: one list of unticked boxes, one
// per build with a finding behind it, with its reason on the line below.
function AnswersTodo(_props: { items: Item[] }) {
  const picked = USE_CASES.groups.flatMap((g) => g.cases);
  const box =
    "mt-0.5 h-[18px] w-[18px] shrink-0 rounded-[5px] border-[1.5px] border-[#c4c4c4]";
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col">
        <ul className="flex flex-col divide-y divide-gray-stroke border-t border-gray-stroke [&>li:last-child]:pb-0">
          {picked.map((c) => (
            <li key={c.item.title} className="flex items-start gap-3.5 py-3.5">
              <span aria-hidden className={box} />
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
                  {c.item.title}
                </span>
                <span className="text-[14px] leading-[1.45] text-gray-light">
                  {c.why}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// 2f · To-do list, with icons — the same list, each row led by an icon for
// the kind of work the build helps with, in place of the checkbox.
const AREA_ICON: Record<string, string> = {
  "Prioritization and roadmap": directionIcon,
  "Data analysis and metrics": metricsIcon,
  "Customer interviews": usersIcon,
  "Status updates": writeIcon,
};

function AnswersTodoIcons(_props: { items: Item[] }) {
  const picked = USE_CASES.groups.flatMap((g) => g.cases);
  return (
    <ul className="flex flex-col divide-y divide-gray-stroke border-t border-gray-stroke [&>li:last-child]:pb-0">
      {picked.map((c) => (
        <li key={c.item.title} className="flex items-start gap-3.5 py-3.5">
          <InlineIcon
            svg={AREA_ICON[c.area] ?? lightBulbIcon}
            className="mt-0.5 h-5 w-5 shrink-0 text-gray-dark"
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
              {c.item.title}
            </span>
            <span className="text-[14px] leading-[1.45] text-gray-light">
              {c.why}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

// 3 · In your program — the same picks, tied to the level each is built in.
// The first level's top picks lead; the rest sit in a column per level.
function UseCasesInProgram(_props: { items: Item[] }) {
  const { top, others } = USE_CASES;
  const levels = PLAN_LEVELS.filter((l) => l.n >= START_LEVEL).map((l) => ({
    level: l,
    cases: others.filter((c) => c.level === l.n),
  }));
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col">
        <p className={useCaseSub}>
          Picked from your results. These three come first, and the rest follow
          as you move through the levels.
        </p>
        <ul className="mt-3 flex flex-col divide-y divide-gray-stroke border-y border-gray-stroke">
          {top.map((c) => (
            <li
              key={c.item.title}
              className="flex flex-col gap-x-8 gap-y-2 py-5 sm:flex-row sm:items-start"
            >
              <span className="flex h-7 shrink-0 items-center self-start rounded-md bg-gray-hover px-2.5 text-[13px] font-semibold tabular-nums leading-none text-gray-light">
                Level {c.level}
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <span className="font-serif text-[22px] font-medium leading-[1.2] text-gray-dark">
                  {c.item.title}
                </span>
                <span className="text-[14px] leading-[1.45] text-gray-light">
                  {c.why}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-5 rounded-2xl bg-gray-hover p-5">
        <span className={useCaseLabel}>Later in the program</span>
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-3">
          {levels.map(({ level, cases }) => (
            <div key={level.n} className="flex flex-col gap-3">
              <span className="text-[14px] font-semibold leading-[1.35] text-gray-dark">
                {level.n === START_LEVEL ? "Also in " : ""}Level {level.n}
              </span>
              <ul className="flex flex-col gap-2.5">
                {cases.map((c) => (
                  <li
                    key={c.item.title}
                    className="text-[14px] font-medium leading-[1.35] text-gray-light"
                  >
                    {c.item.title}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 4 · Ranked — one list ordered by the time each could give back. The top
// three get a large numeral, the reason and the estimate; the rest are rows.
function UseCasesRanked(_props: { items: Item[] }) {
  const { top, others } = USE_CASES;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col">
        <p className={useCaseSub}>
          Ranked by how much of your week each one could give back, from what
          you told us.
        </p>
        <ol className="mt-3 flex flex-col divide-y divide-gray-stroke border-y border-gray-stroke">
          {top.map((c, i) => (
            <li key={c.item.title} className="flex items-start gap-5 py-5">
              <span className="w-8 shrink-0 font-serif text-[40px] font-medium leading-none text-[#2c42a1]">
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-[17px] font-semibold leading-[1.3] text-gray-dark">
                  {c.item.title}
                </span>
                <span className="text-[14px] leading-[1.45] text-gray-light">
                  {c.why}
                </span>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <span className="text-[17px] font-semibold leading-[1.3] text-gray-dark">
                  {c.hours}
                </span>
                <span className="text-[12px] leading-[1.45] text-gray-extra-light">
                  back a week
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <ol className="grid grid-cols-1 gap-x-10 gap-y-3 sm:grid-cols-2">
        {others.map((c, i) => (
          <li key={c.item.title} className="flex items-baseline gap-3">
            <span className="w-5 shrink-0 text-[13px] font-medium tabular-nums leading-[1.35] text-gray-extra-light">
              {i + top.length + 1}
            </span>
            <span className="min-w-0 flex-1 text-[14px] font-medium leading-[1.35] text-gray-light">
              {c.item.title}
            </span>
            <span className="shrink-0 text-[13px] leading-[1.35] text-gray-extra-light">
              {c.hours}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const DEFAULT_BUILDS_TITLE = "What you'll walk away with";

const PLAN_VARIANTS: {
  id: string;
  label: string;
  title?: string;
  View: (props: { items: Item[] }) => ReactNode;
}[] = [
  {
    id: "answerstodo",
    label: "From your answers: to-do list",
    title: "What to build, based on what you told us",
    View: AnswersTodo,
  },
  {
    id: "answerstodoicons",
    label: "From your answers: to-do list (icons)",
    title: "What to build, based on what you told us",
    View: AnswersTodoIcons,
  },
  {
    id: "answerssky",
    label: "From your answers: lists on the sky",
    title: "What to build, based on what you told us",
    View: AnswersTodo,
  },
  {
    id: "answersrows",
    label: "From your answers: rows",
    title: "What to build, based on what you told us",
    View: AnswersRows,
  },
  {
    id: "answerscards",
    label: "From your answers: cards",
    title: "What to build, based on what you told us",
    View: AnswersCards,
  },
  {
    id: "answerstabs",
    label: "From your answers: pick a finding",
    title: "What to build, based on what you told us",
    View: AnswersTabs,
  },
  {
    id: "answersquotes",
    label: "From your answers: quotes",
    title: "What to build, based on what you told us",
    View: AnswersQuotes,
  },
  {
    id: "toppicks",
    label: "Top picks",
    title: "Where AI could do the most for you",
    View: UseCasesTopPicks,
  },
  {
    id: "inprogram",
    label: "In your program",
    title: "What you'll build in the program",
    View: UseCasesInProgram,
  },
  {
    id: "ranked",
    label: "Ranked",
    title: "Your top AI use cases",
    View: UseCasesRanked,
  },
  { id: "nextlater", label: "Next + later", View: PlanNextLater },
  { id: "timeline", label: "Timeline", View: PlanTimeline },
  {
    id: "nextlaterlist",
    label: "Next + later (lists)",
    View: PlanNextLaterList,
  },
  { id: "itinerary", label: "Itinerary", View: PlanItinerary },
  { id: "board", label: "Next, later", View: PlanBoard },
  { id: "milestones", label: "Milestones", View: PlanMilestones },
  { id: "cards", label: "Cards", View: BuildCards },
];

// 2g · Lists on the sky — the to-do list as two white cards, stacked: what
// to build next (the starting level's builds) and everything later. Each
// holds a bordered list of unticked boxes. This layout sits on the blue sky,
// above the clouds, instead of on the white below them.
function BuildsOnSky({
  variant,
  setVariant,
}: {
  variant: string;
  setVariant: (id: string) => void;
}) {
  const picked = USE_CASES.groups.flatMap((g) => g.cases);
  const sections = [
    {
      title: "What you'll build next",
      cases: picked.filter((c) => c.level === START_LEVEL),
      meta: (c: UseCase) => c.area,
    },
    {
      title: "Later",
      cases: picked
        .filter((c) => c.level !== START_LEVEL)
        .sort((x, y) => x.level - y.level),
      meta: (c: UseCase) => `${c.area} · Level ${c.level}`,
    },
  ];
  return (
    <div className="relative z-10 px-6 pb-6 pt-[250px] sm:px-12 sm:pb-12">
      <ul className="flex flex-col gap-4">
        {sections.map((sec, i) => (
          <li
            key={sec.title}
            className="flex flex-col gap-5 rounded-3xl bg-white p-6 shadow-[0px_8px_24px_-8px_rgba(16,40,72,0.25)]"
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-serif text-[28px] font-medium leading-[1.2] text-gray-dark">
                {sec.title}
              </h3>
              {/* Temporary: the layout picker, across from the first headline. */}
              {i === 0 && (
                <VariantMenu
                  options={PLAN_VARIANTS}
                  value={variant}
                  onChange={setVariant}
                />
              )}
            </div>
            <ul className="flex flex-col divide-y divide-gray-stroke rounded-xl border border-gray-stroke">
              {sec.cases.map((c) => (
                <li
                  key={c.item.title}
                  className="flex items-start gap-3.5 px-4 py-3.5"
                >
                  <span
                    aria-hidden
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded-[5px] border-[1.5px] border-[#c4c4c4]"
                  />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
                      {c.item.title}
                    </span>
                    <span className="text-[14px] leading-[1.45] text-gray-light">
                      {sec.meta(c)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The one layout that sits on the sky instead of on the white below it.
const SKY_VARIANT = "answerssky";

function Builds({
  items,
  variant,
  setVariant,
}: {
  items: Item[];
  variant: string;
  setVariant: (id: string) => void;
}) {
  const { View, title } = PLAN_VARIANTS.find((v) => v.id === variant)!;
  // The plan layouts lead with the first build, so builds with a picture go
  // first; the cards keep the library's order.
  const ordered = useMemo(
    () =>
      [...items].sort(
        (a, b) =>
          Number(a.collection === "Skills") - Number(b.collection === "Skills"),
      ),
    [items],
  );
  return (
    <>
      <div
        className={`flex items-start justify-between gap-4 ${variant === "cards" ? "mb-3" : ""}`}
      >
        <h3 className={cardTitle}>{title ?? DEFAULT_BUILDS_TITLE}</h3>
        {/* Temporary: the layout picker, tucked behind a three-dot menu. */}
        <VariantMenu
          options={PLAN_VARIANTS}
          value={variant}
          onChange={setVariant}
        />
      </div>
      {variant === "cards" ? (
        <View items={items} />
      ) : (
        // The cards run off the card's bottom edge; the plans need its padding.
        <div className="pb-8 sm:pb-12">
          <View items={ordered} />
        </div>
      )}
    </>
  );
}

// Builds from outside the product category that fit this person's results:
// the people, metrics and hiring work AI hasn't reached yet, and the agents
// the later levels build towards. Added after the product builds.
const EXTRA_PRODUCT_BUILDS = [
  "Build a 1:1 prep assistant",
  "Automate your recurring reports",
  "Design your AI chief of staff",
  "Build an agent that finds where work gets stuck",
  "Automate support ticket triage",
  "Automate interview debrief summaries",
  "Create interview scorecards for every role",
  "Build a new hire onboarding assistant",
];

// The top of the roadmap half of the page: a blue sky with the assigned level
// and the orb, a bank of cloud under it, a fade into white, and on the white
// the builds to do next.
function Roadmap() {
  // Entrance, replayed every time the card scrolls into view: the clouds
  // rise first, then the headline, the label under it, and last the orb. It
  // starts once a quarter of the sky is showing and resets (instantly, out
  // of sight) when the sky has left the screen entirely.
  const sky = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const el = sky.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setEntered(false);
        else if (entry.intersectionRatio >= 0.25) setEntered(true);
      },
      { threshold: [0, 0.25] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Fade and rise from `rise` px below, starting `delay` ms after entering.
  // Only the way in is animated; the reset has no transition.
  const enter = (delay: number, rise: number) => ({
    className: entered
      ? "transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:transition-none"
      : "",
    style: {
      transitionDelay: entered ? `${delay}ms` : "0ms",
      opacity: entered ? 1 : 0,
      transform: entered ? "none" : `translateY(${rise}px)`,
    },
  });
  const label = enter(640, 16);
  const headline = enter(500, 20);

  // The builds to look forward to: the hub's library, filtered to the
  // person's category (product, unless they've picked another).
  const { selectedCategory } = useSelectedCategory();
  const category = selectedCategory ?? "Product";
  const builds = useMemo(() => {
    const matches = ITEMS.filter(
      (it) =>
        it.collection !== "Community builds" &&
        it.categories.includes(category),
    );
    if (!matches.length) return SALES_RECOMMENDED_ITEMS;
    const extras =
      category === "Product"
        ? EXTRA_PRODUCT_BUILDS.flatMap((title) => {
            const it = ITEMS.find((x) => x.title === title);
            return it && !matches.includes(it) ? [it] : [];
          })
        : [];
    return [...matches, ...extras].slice(0, 16);
  }, [category]);
  const clouds = enter(0, 56);
  const [variant, setVariant] = useState(SKY_VARIANT);
  const onSky = variant === SKY_VARIANT;

  return (
    <section
      id="roadmap"
      className="scroll-mt-[var(--section-offset,94px)] overflow-hidden rounded-2xl border border-gray-stroke bg-white"
    >
      <div ref={sky} className="relative bg-[#3889CB]">
        <div className="flex items-start justify-between gap-6 px-6 pt-10 sm:px-12 sm:pt-14">
          <div className="flex min-w-0 flex-col gap-1">
            <h2
              className={`bg-[linear-gradient(180deg,#F8F9F4_1.36%,#99D2FF_137.88%)] bg-clip-text pb-2 font-serif text-[48px] font-medium leading-[1.05] tracking-normal text-transparent sm:text-[80px] ${headline.className}`}
              style={headline.style}
            >
              Your Roadmap
            </h2>
            <span
              className={`text-[14px] font-semibold uppercase leading-[1.5] tracking-[0.1em] text-white/85 ${label.className}`}
              style={label.style}
            >
              Start in Level {START_LEVEL}
            </span>
          </div>
          {/* The orb plays its own built-in entrance (dots spiralling in),
              last, about a second after the clouds start. The box holds its place while it's away. */}
          <div className="hidden h-[72px] w-[72px] shrink-0 sm:block">
            {entered && <LelandOrb size={72} ink="#ffffff" delay={1100} />}
          </div>
        </div>

        {/* One layout puts the builds here, on the sky above the clouds. */}
        {onSky && <BuildsOnSky variant={variant} setVariant={setVariant} />}

        {/* The cloud, and over its lower third a fade that reaches solid
            white right at the image's bottom edge, so the content below
            starts on white with no seam. In the sky layout the cloud sits
            at the bottom of the sky, behind the lists, with no fade. */}
        <div
          className={
            onSky
              ? "pointer-events-none absolute inset-x-0 bottom-0"
              : "relative mt-8 sm:mt-16"
          }
        >
          <img
            src={cloudCutout}
            alt=""
            draggable={false}
            className={`block w-full select-none ${clouds.className}`}
            style={clouds.style}
          />
          {!onSky && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-[62%] h-[70%]"
              style={{
                background:
                  "linear-gradient(180deg, rgba(207, 209, 221, 0.00) 0%, #FFF 54.5%)",
              }}
            />
          )}
        </div>
      </div>

      {/* On the white the sky fades into: the builds ahead. */}
      {!onSky && (
        <div className="relative flex flex-col gap-6 px-6 pt-2 sm:px-12">
          <Builds items={builds} variant={variant} setVariant={setVariant} />
        </div>
      )}
    </section>
  );
}

// The Builder Program: the timeline of all five levels, showing which ones
// the person tested out of and where they start.
function ProgramLevels() {
  return (
    <section id="program" className={`${card} gap-8`}>
      <h3 className={cardTitle}>Your program</h3>
      <ol className="flex flex-col">
        {PLAN_LEVELS.map((level, i) => (
          <PlanStop
            key={level.n}
            level={level}
            last={i === PLAN_LEVELS.length - 1}
          />
        ))}
      </ol>
    </section>
  );
}

// Quick wins, in their own card under the roadmap: a few small
// fixes and habits, each with how long it takes.
// Sample data.
const EXPERIMENTS = [
  {
    title: "Check three things before a PRD or the monthly update leaves you",
    body: "Facts checked, assumptions named, one thing only you know added.",
    time: "5 min per doc",
  },
  {
    title: "Open your next status update by asking AI for the first draft",
    body: "Paste the week's Linear changes and edit what comes back. Status updates still start from a blank page.",
    time: "10 min",
  },
  {
    title: "Bring AI into your weekly metrics review once",
    body: "AI has not touched this area yet. Ask it to find the one number that changed most and why.",
    time: "15 min",
  },
  {
    title: "Write one line after each win: what you stopped doing",
    body: "It makes the freed time visible, to you and to us the next time you take this.",
    time: "2 min",
  },
];

function Experiments() {
  return (
    <section id="experiments" className={card}>
      <h3 className={cardTitle}>Quick fixes and good habits</h3>
      {/* Plain rows on the card, each with the light bulb from "Suggestions
          to improve" and the time it takes at the right. */}
      <div className="flex flex-col gap-7">
        {EXPERIMENTS.map((e) => (
          <div key={e.title} className="flex items-center gap-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F1E6] text-[#674D39]">
              <InlineIcon svg={lightBulbIcon} className="h-5 w-5" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[15px] font-semibold leading-[1.3] text-gray-dark">
                {e.title}
              </span>
              <span className="text-[14px] font-normal leading-[1.4] text-gray-light">
                {e.body}
              </span>
            </div>
            <span className="shrink-0 whitespace-nowrap pl-3 text-[13px] font-medium leading-[1.4] text-gray-extra-light">
              {e.time}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

// The closing banner. Its headline and button fade and rise in, one after the
// other, each time the banner scrolls into view (the same entrance as the
// roadmap's sky), and reset out of sight once it has left the screen.
function CtaBanner() {
  const banner = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const el = banner.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setEntered(false);
        else if (entry.intersectionRatio >= 0.4) setEntered(true);
      },
      { threshold: [0, 0.4] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Fade and rise from `rise` px below, starting `delay` ms after entering.
  const enter = (delay: number, rise: number) => ({
    className: entered
      ? "transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:transition-none"
      : "",
    style: {
      transitionDelay: entered ? `${delay}ms` : "0ms",
      opacity: entered ? 1 : 0,
      transform: entered ? "none" : `translateY(${rise}px)`,
    },
  });
  const headline = enter(0, 20);
  const cta = enter(180, 16);

  return (
    <div
      ref={banner}
      className="flex flex-col items-center gap-4 rounded-2xl bg-[#4a6b3a] bg-cover bg-center px-8 py-[88px] text-center sm:py-28"
      style={{ backgroundImage: `url("${ctaCover}")` }}
    >
      <h2
        className={`font-serif text-[36px] font-medium leading-[1.1] text-white [text-wrap:balance] sm:text-[44px] ${headline.className}`}
        style={headline.style}
      >
        Ready to take your next step?
      </h2>
      {/* The wrapper carries the entrance, so it doesn't fight the button's
          own hover transition. */}
      <div className={cta.className} style={cta.style}>
        <Button
          size="lg"
          variant="white"
          rounded="rounded-full"
          className={`font-semibold ${SOLID_WHITE_HOVER}`}
        >
          Start level {START_LEVEL}
        </Button>
      </div>
    </div>
  );
}

// ── Scoring modal ───────────────────────────────────────────────────────────
const SCORING_ROWS: [string, string, string, string][] = [
  ["Opportunity awareness", "3.7", "15%", "+0.08"],
  ["Workflow integration", "4.1", "25%", "+0.13"],
  ["Delegation depth", "4.4", "25%", "+0.13"],
  ["Output judgement", "3.1", "15%", "+0.08"],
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
// `embedded` drops the page's own chrome (top bar, beige page, sidebar) so the
// results can sit inside another shell — /ai-admin's team member view, which
// renders NAV in its own sidebar.
export default function AssessmentPlan({
  embedded = false,
}: { embedded?: boolean } = {}) {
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
        if (el && el.getBoundingClientRect().top <= (embedded ? 180 : 140))
          current = id;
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
      <div className={embedded ? "" : "min-h-screen bg-[#F9F8F3] pt-[70px]"}>
        {!embedded && <TopBar />}

        {/* Header spans the full width; sidebar and content sit side by side below it. */}
        <div
          className={
            embedded
              ? "flex flex-col gap-8 pb-[60px] [--section-offset:148px]"
              : "mx-auto flex max-w-[1240px] flex-col gap-8 px-4 pb-[100px] pt-10 sm:px-6"
          }
        >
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

          {/* Embedded: no sidebar, so the table of contents is a floating bar
              that sticks under the top nav while the page scrolls. */}
          {embedded && (
            <nav
              aria-label="On this page"
              className="sticky top-[73px] z-20 flex items-center gap-1 overflow-x-auto rounded-full border border-[#222222]/[0.12] bg-white p-1.5 shadow-[0px_4px_8px_-2px_rgba(16,24,40,0.10),0px_2px_4px_-2px_rgba(16,24,40,0.06)] [scrollbar-width:none]"
            >
              {TOC.map((group, g) => (
                <Fragment key={g}>
                  {g > 0 && (
                    <span
                      aria-hidden
                      className="mx-1 h-5 w-px shrink-0 bg-gray-stroke"
                    />
                  )}
                  {group.map((t) => (
                    <Anchor
                      key={t.label}
                      to={t.ids[0]}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-2 text-[14px] leading-[1.2] transition-colors ${
                        t.ids.includes(active)
                          ? "bg-[#222222]/5 font-semibold text-gray-dark"
                          : "font-medium text-gray-light hover:text-gray-dark"
                      }`}
                    >
                      {t.label}
                    </Anchor>
                  ))}
                </Fragment>
              ))}
            </nav>
          )}

          <div className="flex items-start gap-6">
            {/* Sidebar — sticky beside the content: one card of nav rows for the
                results, a second for the plan. */}
            <div
              className={`sticky top-[94px] -m-2 hidden max-h-[calc(100vh-94px)] w-[256px] shrink-0 flex-col gap-3 overflow-y-auto p-2 ${embedded ? "" : "md:flex"}`}
            >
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
                    onClick={() => scrollToId("roadmap")}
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

              <Roadmap />
              <Experiments />
              <ProgramLevels />

              <CtaBanner />

              {/* Footer */}
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="flex flex-wrap gap-4">
                  <Anchor to="work" className={footerLink}>
                    Your answers, area by area
                  </Anchor>
                  <Anchor to="work" className={footerLink}>
                    Download your answers
                  </Anchor>
                  <Anchor to="roadmap" className={footerLink}>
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
