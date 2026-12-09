import { useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/Button";
import { LelandMark } from "./ai-onboarding/LelandWordmark";
import { BreakdownCard, type LevelDimension } from "../components/YourLevelCard";
import { ContentCard, ITEMS, sectionTitle, type Item } from "./ProgramHub";

// Assessment wrap-up — the "You're all done" results screen shown after a
// user finishes the AI-readiness assessment. Standalone full-screen surface
// (no app chrome): a co-branded top bar, a centered result header, a gauge
// hero that places the person on a five-level scale, the per-dimension
// breakdown, and a personalized plan of builds for each area to improve.
// Front-end only — all scores are sample data.

// ── Co-brand top bar ────────────────────────────────────────────────────────
function PartnerMark({ className = "" }: { className?: string }) {
  // Stand-in "NorthRock" mark — a blue peak.
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M12 3.5 21 20H3L12 3.5Z" fill="#1E6FE8" />
      <path d="M12 3.5 16 11l-2.4 1.6L12 10l-1.6 2.6L8 11l4-7.5Z" fill="#0B3E8C" />
    </svg>
  );
}

function TopBar({ onStartOver }: { onStartOver: () => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-center px-4 pt-4">
      <div className="pointer-events-auto flex w-full max-w-[1200px] items-center justify-between gap-4 rounded-full border border-black/5 bg-white/90 py-2.5 pl-5 pr-3 shadow-[0_2px_12px_rgba(16,24,40,0.06)] backdrop-blur-md">
        <div className="flex items-center gap-3">
          <LelandMark className="h-[22px] w-[22px] text-gray-dark" />
          <span className="text-black/15">×</span>
          <div className="flex items-center gap-1.5">
            <PartnerMark className="h-[18px] w-[18px]" />
            <span className="text-[15px] font-semibold text-gray-dark">NorthRock</span>
          </div>
        </div>
        <Button size="sm" variant="ghost" rounded="rounded-full" onClick={onStartOver}>
          Start over
        </Button>
      </div>
    </div>
  );
}

// ── Result header ───────────────────────────────────────────────────────────
function CheckBadge() {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1DB954]">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M5 13l4 4L19 7" />
      </svg>
    </span>
  );
}

function ResultHeader() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-center gap-3">
          <CheckBadge />
          <div className="flex flex-col">
            <span className="text-[16px] font-semibold text-gray-dark">Tanner · Design</span>
            <span className="text-[14px] text-gray-light">tanner@joinleland.com</span>
          </div>
        </div>
        <span className="pt-1.5 text-[14px] text-gray-light">Nov 18, 2026 · Based on your answers</span>
      </div>

      <div className="flex flex-col items-center gap-3 text-center">
        <h1 className="font-serif text-[56px] font-medium leading-[1.05] text-gray-dark max-sm:text-[40px]">
          You&rsquo;re all done.
        </h1>
        <p className="text-[16px] leading-[1.5] text-gray-light">
          (mock) Scored from coverage alone because no API key is set locally.
        </p>
      </div>
    </div>
  );
}

// ── Gauge hero ──────────────────────────────────────────────────────────────
// A five-segment semicircular gauge with a needle, placing the user on the
// AI-fluency scale. SVG, driven by `value` (0..1 across the whole arc).
const GAUGE_LEVELS = ["AI Starter", "AI Explorer", "AI Fluent", "AI Proficient", "AI-Native"];
const GAUGE_COLORS = ["#e8eefb", "#c2d4f8", "#7aa2f1", "#2f6cf0", "#1b2f6e"];

function LevelGauge({ value, levelLabel }: { value: number; levelLabel: string }) {
  const cx = 300;
  const cy = 300;
  const outerR = 230;
  const innerR = 166;
  const labelR = 262;
  const gap = 1.4; // degrees of spacing between segments
  const segSpan = 180 / GAUGE_LEVELS.length; // 36°
  const activeIndex = Math.min(Math.floor(value * GAUGE_LEVELS.length), GAUGE_LEVELS.length - 1);

  const polar = (r: number, deg: number): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  };

  const segPath = (a0: number, a1: number) => {
    const [x1, y1] = polar(outerR, a0);
    const [x2, y2] = polar(outerR, a1);
    const [x3, y3] = polar(innerR, a1);
    const [x4, y4] = polar(innerR, a0);
    // a0 > a1 (angles decrease left→right), so the outer arc sweeps clockwise (1).
    return `M${x1} ${y1} A${outerR} ${outerR} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${innerR} ${innerR} 0 0 0 ${x4} ${y4} Z`;
  };

  const needleAngle = 180 - value * 180;
  const [nx, ny] = polar(innerR - 16, needleAngle);

  return (
    <svg viewBox="0 10 600 320" className="w-full" role="img" aria-label={`${levelLabel} on the AI-fluency scale`}>
      {GAUGE_LEVELS.map((label, i) => {
        const a0 = 180 - i * segSpan - gap;
        const a1 = 180 - (i + 1) * segSpan + gap;
        return <path key={label} d={segPath(a0, a1)} fill={GAUGE_COLORS[i]} />;
      })}

      {/* Labels at each segment's midpoint angle */}
      {GAUGE_LEVELS.map((label, i) => {
        const mid = 180 - (i + 0.5) * segSpan;
        const [lx, ly] = polar(labelR, mid);
        return (
          <text
            key={`l-${label}`}
            x={lx}
            y={ly}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="17"
            fontWeight={i === activeIndex ? 600 : 400}
            fill={i === activeIndex ? "#222222" : "#9aa0a6"}
          >
            {label}
          </text>
        );
      })}

      {/* Needle */}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#1a1a1a" strokeWidth="4" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="11" fill="#1a1a1a" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.5h.01" />
    </svg>
  );
}

// Collapses its children to `collapsedHeight`, fading the clipped overflow out
// to the page background, with a "Show more / Show less" toggle that animates
// the reveal. Measures the full content height so the open animation lands
// exactly on the real height.
function CollapsibleGrid({ children, collapsedHeight = 470 }: { children: React.ReactNode; collapsedHeight?: number }) {
  const [expanded, setExpanded] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fullHeight, setFullHeight] = useState(0);

  useLayoutEffect(() => {
    const measure = () => setFullHeight(contentRef.current?.scrollHeight ?? 0);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Nothing to collapse if the content already fits.
  const collapsible = fullHeight > collapsedHeight + 24;

  return (
    <div className="flex flex-col items-center">
      <motion.div
        className="relative w-full overflow-hidden"
        initial={false}
        animate={{ height: !collapsible || expanded ? fullHeight : collapsedHeight }}
        transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
      >
        <div ref={contentRef}>{children}</div>
        <AnimatePresence>
          {collapsible && !expanded && (
            <motion.div
              key="fade"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
              style={{ background: "linear-gradient(to bottom, rgba(244,244,243,0), #f4f4f3 85%)" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            />
          )}
        </AnimatePresence>
      </motion.div>

      {collapsible && (
        <Button
          size="md"
          variant="outline"
          rounded="rounded-full"
          className="mt-4 font-semibold shadow-[0_1px_2px_0_rgba(16,24,40,0.05)]"
          onClick={() => setExpanded((e) => !e)}
        >
          {expanded ? "Show less" : "Show more"}
          <svg
            className={`transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
            width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </Button>
      )}
    </div>
  );
}

function YourLevelSection() {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-8 rounded-[24px] border border-[#e5e5e5] bg-white p-7 shadow-[0_1px_2px_0_rgba(16,24,40,0.05)] sm:flex-row sm:items-center sm:justify-between sm:gap-10 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-1">
          <div className="flex items-center gap-1.5 text-[14px] font-medium text-[#4c4c4c]">
            Your level
            <span className="text-[#4c4c4c]"><InfoIcon /></span>
          </div>
          <h2 className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span className="font-serif text-[40px] font-medium leading-none text-gray-dark max-sm:text-[32px]">AI Fluent</span>
            <span className="text-[22px] text-gray-light max-sm:text-[18px]">as an individual</span>
          </h2>
          <p className="max-w-[48ch] text-[15px] leading-[1.5] text-[#222222]">
            Has the fundamentals: clear prompts, real context, safe habits. Next is Applying — AI built
            into real workflows, like drafts, decks and tools.
          </p>
        </div>
        <div className="w-full shrink-0 sm:w-[340px]">
          <LevelGauge value={0.44} levelLabel="AI Fluent" />
        </div>
      </div>

      {/* Per-dimension breakdown — collapses to a couple of rows with a fade. */}
      <CollapsibleGrid>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LEVEL_DIMENSIONS.map((dim) => (
            <BreakdownCard key={dim.index} dim={dim} />
          ))}
        </div>
      </CollapsibleGrid>
    </section>
  );
}

// ── Personalized plan ───────────────────────────────────────────────────────
function buildsByTitle(titles: string[]): Item[] {
  return titles.map((t) => ITEMS.find((it) => it.title === t)).filter((x): x is Item => Boolean(x));
}

function ScoreChip({ score, target, max }: { score: number; target: number; max: number }) {
  return (
    <div className="flex shrink-0 items-center gap-2 rounded-full bg-[#222222]/[0.04] px-3.5 py-2 text-[13px] font-medium text-gray-dark">
      <span className="text-gray-light">Now</span>
      <span className="tabular-nums">{score}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-light" aria-hidden>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
      <span className="text-gray-light">Goal</span>
      <span className="tabular-nums text-[#2f6cf0]">{target}</span>
      <span className="text-gray-light">of {max}</span>
    </div>
  );
}

type PlanStep = { dim: LevelDimension; target: number; focus: string; builds: Item[] };

function PlanStepCard({ step, index }: { step: PlanStep; index: number }) {
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-gray-stroke p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2f6cf0]/[0.1] text-[13px] font-semibold tabular-nums text-[#2f6cf0]">
            {index + 1}
          </span>
          <div className="flex flex-col gap-1.5">
            <h3 className="text-[18px] font-semibold leading-[1.3] text-gray-dark">{step.dim.title}</h3>
            <p className="max-w-[60ch] text-[15px] leading-[1.5] text-gray-light">{step.focus}</p>
          </div>
        </div>
        <ScoreChip score={step.dim.score} target={step.target} max={step.dim.max} />
      </div>

      <div className="grid grid-cols-2 gap-4 pl-[42px] sm:grid-cols-3 max-sm:pl-0">
        {step.builds.map((b) => (
          <ContentCard key={b.title} item={b} />
        ))}
      </div>
    </div>
  );
}

function ImprovementPlan({ steps }: { steps: PlanStep[] }) {
  return (
    <section className="flex flex-col gap-7 rounded-[24px] border border-[#e5e5e5] bg-white p-[22px] shadow-[0_1px_2px_0_rgba(16,24,40,0.05)] sm:p-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5 text-[14px] font-medium text-[#4c4c4c]">
          Your plan
          <span className="text-[#4c4c4c]"><InfoIcon /></span>
        </div>
        <h2 className={sectionTitle}>A path built for where you are</h2>
        <p className="max-w-[72ch] text-[16px] leading-[1.5] text-gray-light">
          Six areas have the most room to grow. Here&rsquo;s what to focus on in each, with specific
          builds to get you there.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {steps.map((step, i) => (
          <PlanStepCard key={step.dim.index} step={step} index={i} />
        ))}
      </div>

      <div className="flex flex-col items-start gap-3 border-t border-gray-stroke pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[15px] leading-[1.5] text-gray-light">
          Your builds are organized into a roadmap you can work through at your own pace.
        </p>
        <Button size="lg" variant="primary" rounded="rounded-full" className="shrink-0 font-semibold">
          Start my roadmap →
        </Button>
      </div>
    </section>
  );
}

// ── Sample data ─────────────────────────────────────────────────────────────
// Nine scored dimensions behind the roll-up. Six score ≤ 3 (room to grow) and
// three score ≥ 4 (strengths) — the plan below addresses the six.
const LEVEL_DIMENSIONS: LevelDimension[] = [
  { index: "01", title: "Opportunity awareness", description: "Whether you spot the next thing in your week that AI should take on, and stay curious.", score: 3, max: 5, levelLabel: "Analysis" },
  { index: "02", title: "Workflow integration", description: "Whether AI is doing real work in the core of your role, not just the small things around it.", score: 2, max: 5, levelLabel: "Foundations" },
  { index: "03", title: "Delegation depth", description: "How far your use goes: from one-off questions, to work it produces, to workflows it runs.", score: 2, max: 5, levelLabel: "Foundations" },
  { index: "04", title: "Output judgement", description: "Whether you own what AI gives you: telling good from slop and checking it before it goes out.", score: 4, max: 5, levelLabel: "Fluent" },
  { index: "05", title: "Compounding impact", description: "Whether AI has actually changed your work, handing off the heavy parts and freeing your time.", score: 3, max: 5, levelLabel: "Analysis" },
  { index: "06", title: "Responsible use", description: "Whether you keep sensitive data in approved tools and mind what your agents can reach.", score: 4, max: 5, levelLabel: "Fluent" },
  { index: "07", title: "Tool fluency", description: "How comfortably you move between AI tools — picking the right one and getting it set up without friction.", score: 3, max: 5, levelLabel: "Analysis" },
  { index: "08", title: "Prompt craft", description: "Whether you can steer a model with clear context, examples, and constraints to get usable output first try.", score: 5, max: 5, levelLabel: "Native" },
  { index: "09", title: "Automation & agents", description: "Whether you've handed repeatable work to agents and workflows that run with little supervision.", score: 2, max: 5, levelLabel: "Foundations" },
];

const dimByIndex = (index: string) => LEVEL_DIMENSIONS.find((d) => d.index === index)!;

// The plan addresses the six lower-scoring dimensions, each with a handful of
// real builds from the program library.
const PLAN_STEPS: PlanStep[] = [
  {
    dim: dimByIndex("09"),
    target: 4,
    focus: "Hand repeatable work to agents that run with little supervision — start with one multi-step job you do every week.",
    builds: buildsByTitle(["Lux: A Multi-Agent Travel Planning Operating System", "Systematic Debugging", "Sequence Architecture"]),
  },
  {
    dim: dimByIndex("02"),
    target: 4,
    focus: "Move AI off the side tasks and into the core of your role. Rebuild one workflow you repeat so AI does the heavy part.",
    builds: buildsByTitle(["Build a 1:1 prep assistant", "Customer feedback workflow", "Build your job search OS with Claude"]),
  },
  {
    dim: dimByIndex("03"),
    target: 4,
    focus: "Go from one-off questions to work AI produces end to end. Let it draft the deliverable, not just answer.",
    builds: buildsByTitle(["Turning Every Customer Call Into a Ready-to-Send Follow-Up Email", "SOP Creator", "Data Cleaner"]),
  },
  {
    dim: dimByIndex("01"),
    target: 4,
    focus: "Build the habit of spotting what AI should take on next. Set up a system that surfaces the opportunities for you.",
    builds: buildsByTitle(["Create an agent that helps you think through decisions", "Weekly recap", "Trigger Mapping"]),
  },
  {
    dim: dimByIndex("05"),
    target: 4,
    focus: "Turn one-off wins into compounding time back. Put recurring reporting and recaps on autopilot.",
    builds: buildsByTitle(["Revenue Monitor", "QBR Generator", "Personalization Engine"]),
  },
  {
    dim: dimByIndex("07"),
    target: 4,
    focus: "Get fluent moving between tools and packaging what works so you can reuse and share it.",
    builds: buildsByTitle(["Skill Creator", "Share Skills", "Web Design Guidelines"]),
  },
];

export default function AssessmentSummary() {
  const navigate = useNavigate();

  return (
    <div
      className="min-h-screen w-full"
      style={{
        background: "radial-gradient(120% 60% at 50% 0%, #eef2fb 0%, #f4f4f3 55%, #f4f4f3 100%)",
      }}
    >
      <TopBar onStartOver={() => navigate("/")} />

      <main className="mx-auto flex max-w-[1040px] flex-col gap-10 px-4 pb-24 pt-[120px] sm:px-6">
        <ResultHeader />
        <YourLevelSection />
        <ImprovementPlan steps={PLAN_STEPS} />
      </main>
    </div>
  );
}
