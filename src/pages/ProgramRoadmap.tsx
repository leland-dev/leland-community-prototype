import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "../components/Button";
import { PROGRAM_LEVELS, type RoadmapLevel, type RoadmapSession } from "../data/programRoadmap";
import type { LiveSessionBannerBlock, RoleBuild, RoleBuildPickerBlock } from "../data/lessonBlocks";
import { useSelectedCategory } from "../contexts/SelectedCategoryContext";
import { CATEGORY_TO_ROLE } from "../lib/categories";
import { TRACK_STORAGE_KEY, type CourseTrack } from "../components/TrackPickerModal";
import { IconCheck, IconChevronLeft, IconChevronRight, IconDotsHorizontal, Modal, ModalContent, ModalSize, Tag, TagColor, TagSize } from "../components/leland";
import { CalendarIcon } from "../components/SessionCard";
import aiBuilderTile from "../assets/ai-onboarding/aibp-tile.png";

// Real per-session completion — reads the same "content-viewer-completed"
// localStorage store ContentViewer.tsx writes to (keyed "lessonId/sectionId")
// when a learner actually finishes a section there, rather than a hand-set
// count. A session with no lessonId (Levels 2-4 — no hand-authored lesson
// content yet) can never be marked complete or current.
const COMPLETION_KEY = "content-viewer-completed";

function loadCompletedSections(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(COMPLETION_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

// Mirrors ContentViewer's filterSectionsByTrack: a tool-specific setup
// section only counts once that tool is the learner's chosen track.
function trackedSections(session: RoadmapSession, track: CourseTrack | null) {
  return (session.sections ?? []).filter((s) => s.kind !== "blocks" || !s.track || s.track === track);
}

// Mirrors ContentViewer's lessonProgress exactly, so the same percent that
// drives a lesson's progress ring in the course viewer drives it here too.
function sessionProgressPercent(session: RoadmapSession, completed: Set<string>, track: CourseTrack | null): number {
  if (!session.lessonId) return 0;
  const sections = trackedSections(session, track);
  if (sections.length === 0) return 0;
  const done = sections.filter((s) => completed.has(`${session.lessonId}/${s.id}`)).length;
  return (done / sections.length) * 100;
}

// Mirrors pickRoleBuild's matching rule (src/data/lessonBlocks.ts) but returns
// the matched option's whole build list instead of just the first one — the
// roadmap preview shows a couple of real examples, not just one.
function matchedBuilds(picker: RoleBuildPickerBlock, knownRole: string | null): RoleBuild[] {
  const matched = knownRole ? picker.options.filter((opt) => opt.matchesRoles?.includes(knownRole)) : [];
  const option = matched.length === 1 ? matched[0] : (picker.options.find((o) => o.value === "sales") ?? picker.options[0] ?? null);
  return option?.builds ?? picker.fallback.builds;
}

// A session's pooled example builds — every apply-build in the session
// shares one umbrella theme, so their role-build-picker options are combined
// into a single list rather than repeated per outcome card. A preview of
// the picker, not a full browse surface — cap at 3 so it doesn't dominate.
const EXAMPLE_BUILDS_SHOWN = 3;
function ExampleBuilds({ builds }: { builds: RoleBuild[] }) {
  const shown = builds.slice(0, EXAMPLE_BUILDS_SHOWN);
  return (
    <div className="flex flex-col">
      {shown.map((b) => (
        <div key={b.id} className="flex items-center gap-3 border-t border-gray-stroke py-2.5">
          <img src={b.image ?? aiBuilderTile} alt="" className="h-12 w-20 shrink-0 rounded-md border border-gray-stroke object-cover" />
          <span className="line-clamp-2 text-[14px] font-medium text-gray-dark">{b.buildTitle}</span>
        </div>
      ))}
    </div>
  );
}

// The session's build content, as a three-tier fallback: role-matched
// examples to pick from, then the lesson's own Apply-build titles when none
// are role-matched, then a plain build count when there's no Apply content
// at all. Shared by the accordion row's expanded body and the featured-hero
// layout's side column, so both read the same lesson the same way.
function BuildPreview({ session, knownRole }: { session: RoadmapSession; knownRole: string | null }) {
  const allExamples = session.applyBuilds.flatMap((b) => (b.picker ? matchedBuilds(b.picker, knownRole) : []));
  // No role-matched examples at all — nothing learner-facing to show, so
  // skip this section (and its wrapping box) entirely rather than falling
  // back to a generic build count.
  if (allExamples.length === 0) return null;
  return (
    <div className="rounded-xl border border-gray-stroke p-4">
      <p className="text-[14px] font-semibold text-gray-dark">
        Pick a build to try
        {allExamples.length > EXAMPLE_BUILDS_SHOWN && (
          <span className="ml-2 text-[14px] font-normal text-gray-light">+{allExamples.length - EXAMPLE_BUILDS_SHOWN} more</span>
        )}
      </p>
      <div className="mt-2.5">
        <ExampleBuilds builds={allExamples} />
      </div>
    </div>
  );
}

// My Roadmap (real content) — a copy of the alt-nav experience's roadmap
// accordion (see ProgramAltRoadmap.tsx), with our actual Level → Session →
// Build hierarchy slotted in instead of the generic role/focus-area catalog.
//
// Density follows "Option B" from the wireframe review: each session shows
// its lesson title plus a non-clickable preview of 1-2 of its builds (never
// a clickable list — the builds themselves live inside the lesson), and a
// single CTA to continue or start. Every session row is independently
// expandable to show that preview — not just the one you're currently on.

// Sessions aren't gated — jumping ahead is allowed — but exactly one session
// is called out as "current" with a bigger, primary CTA, so there's always a
// clear next step without blocking any other session.
type SessionStatus = "completed" | "current" | "upcoming";

// Toggled from the bottom-left prototype-options menu — every variant
// shares the same featured-hero body (the lesson you're actually on gets
// real display-font real estate, a description, and live session + builds
// alongside it, with everything else folded into a plain list below); they
// differ only in the level switcher/header above it.
// "featured-plain" is the level-card carousel — a small "Level N: Title"
// label sits right above the hero card to tie the two together.
// "featured-tabs" swaps the level-card carousel for a compact row of pill
// tabs in a gray tray (no cover art, no progress ring) — same hero + label
// below it as "featured-plain", just a lighter-weight level switcher above.
// "featured-timeline" uses a slim numbered stepper + big serif level title
// instead of the level-card carousel — the header's own big title already
// names the level, so no extra label above the hero is needed here (unlike
// the other two plain/tabs variants, which have no title elsewhere).
// "featured-breadcrumbs" swaps the level selector for a breadcrumb-style
// row ("Level 1 > Level 2 > ..."), each with a small progress ring/
// checkmark instead of a generic icon — no label above the hero needed,
// same as "featured-tabs"/"featured-plain".
// "featured-timeline-card" keeps the same numbered-circle stepper as
// "featured-timeline", but every level gets its own small bordered card
// directly below its circle (not just the selected one), each linked by a
// short vertical tick — more clickable than a plain text label, still
// compact and minimal (no cover art, unlike the LevelCards carousel). No
// title elsewhere is needed since the selected card already shows it.
type LayoutMode =
  | "featured-plain"
  | "featured-tabs"
  | "featured-timeline"
  | "featured-breadcrumbs"
  | "featured-timeline-card";
const LAYOUT_MODE_KEY = "program-roadmap-prototype-options";

// Shared by the accordion row and the featured hero's side column — same
// bordered box, same icon-left/date-on-top-subtext-below layout, in both
// places now, rather than the hero using a different heading-based format.
function LiveSessionBanner({ liveSession }: { liveSession: LiveSessionBannerBlock }) {
  const dateText = liveSession.time ?? `${liveSession.month} ${liveSession.day}`;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-stroke bg-white p-4">
      <CalendarIcon day={liveSession.day} size="sm" />
      <div className="flex min-w-0 flex-col gap-[2px]">
        <p className="text-[14px] font-semibold leading-[1.2] text-gray-dark">{dateText}</p>
        <p className="text-[14px] leading-[1.4] text-gray-light">Live session available</p>
      </div>
    </div>
  );
}

// Shared chevron for both the level and session headers — rendered twice at
// some call sites (once per breakpoint, toggled with `className`) so it can
// sit in a different row on mobile vs. inline on desktop without duplicating
// the SVG markup itself.
function Chevron({ expanded, className = "" }: { expanded: boolean; className?: string }) {
  return (
    <svg
      className={`text-gray-light transition-transform duration-200 ${expanded ? "rotate-180" : ""} ${className}`}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

// A session's progress, as a filling horizontal bar — sits to the left of
// the chevron instead of the title, with a checkmark once it's done.
function SessionProgressBar({ percent, className = "inline-flex" }: { percent: number; className?: string }) {
  const complete = percent >= 100;
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <span className={`shrink-0 items-center gap-2 ${className}`}>
      <span className="relative h-1.5 w-16 overflow-hidden rounded-full bg-gray-stroke sm:w-20">
        <span className="absolute inset-y-0 left-0 rounded-full bg-gray-dark" style={{ width: `${clamped}%` }} />
      </span>
      {complete && <IconCheck className="size-3.5 shrink-0 text-gray-dark" />}
    </span>
  );
}

// Resume where the learner left off — the first not-yet-completed tracked
// section — same resume logic ContentViewer itself would land on; falls back
// to the first section when nothing's been completed yet. Shared by the
// accordion row and the featured hero, since both need the same "where does
// this lesson's CTA actually send you" answer.
function useSessionCourseUrl(session: RoadmapSession, completedSections: Set<string>, track: CourseTrack | null) {
  const sections = session.lessonId ? trackedSections(session, track) : [];
  const resumeSection = sections.find((s) => !completedSections.has(`${session.lessonId}/${s.id}`)) ?? sections[0];
  return session.lessonId && resumeSection ? `/content-viewer/${session.lessonId}/${resumeSection.id}` : null;
}

function SessionCtaButton({
  status,
  percent,
  lessonLabel,
  courseUrl,
  variant = "primary",
  className = "",
}: {
  status: SessionStatus;
  percent: number;
  lessonLabel: string;
  courseUrl: string | null;
  // Only the featured hero's own lesson gets the yellow primary treatment —
  // plain accordion rows (including the "more lessons" list under the
  // featured layout, where the hero's primary button is already on screen)
  // use secondary so there's never two yellow buttons competing for
  // attention at once.
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const navigate = useNavigate();
  return (
    <Button
      size="md"
      variant={variant}
      rounded="rounded-full"
      className={`shrink-0 font-semibold ${className}`}
      onClick={(e) => {
        e.stopPropagation();
        if (courseUrl) navigate(courseUrl);
      }}
    >
      {status === "completed" ? "Review" : percent > 0 ? `Resume ${lessonLabel}` : `Start ${lessonLabel}`}
    </Button>
  );
}

function SessionRow({
  session,
  status,
  percent,
  knownRole,
  expanded,
  onToggle,
  completedSections,
  track,
}: {
  session: RoadmapSession;
  status: SessionStatus;
  percent: number;
  knownRole: string | null;
  expanded: boolean;
  onToggle: () => void;
  completedSections: Set<string>;
  track: CourseTrack | null;
}) {
  const courseUrl = useSessionCourseUrl(session, completedSections, track);
  // "Session N" (the data's internal ordinal) reads as "Lesson N" everywhere
  // learner-facing, matching the course player's own terminology.
  const lessonLabel = session.ordinal.replace("Session", "Lesson");
  return (
    <div className="overflow-hidden rounded-xl border border-gray-stroke">
      <div
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
        className={`flex w-full flex-col bg-white px-5 text-left lg:px-6 ${expanded ? "pt-5 pb-6" : "py-6"}`}
      >
        {/* Title block on the left, CTA + chevron on the right — on desktop
            the button sits right up here next to the chevron, not down with
            the progress bar, since it's the heavier element and reads better
            anchored to the row that's always visible. Hidden on mobile
            (sm:inline-flex only), where it instead becomes its own
            full-width block after the progress bar below. */}
        <div className="flex w-full items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {/* Same eyebrow-above-title pattern the course player itself uses
                for "Lesson N · Xm" — makes the lesson/level hierarchy legible
                at a glance instead of relying on list position alone. */}
            <p className="text-[14px] font-normal leading-[1.15] text-gray-light">
              {lessonLabel}
              {session.durationMin && ` · ${session.durationMin} min`}
            </p>
            <p className="max-w-[500px] text-[16px] font-semibold text-gray-dark sm:text-[18px]">{session.title}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {expanded && (
              <SessionCtaButton
                status={status}
                percent={percent}
                lessonLabel={lessonLabel}
                courseUrl={courseUrl}
                variant="secondary"
                className="max-md:hidden md:inline-flex"
              />
            )}
            <Chevron expanded={expanded} className="shrink-0" />
          </div>
        </div>
        {expanded && (
          <>
            <p className="mt-1.5 max-w-[500px] text-[14px] leading-[1.5] text-gray-light">{session.description}</p>
            {/* Standalone, full-width row now — no longer sharing a line
                with the CTA, on either breakpoint. */}
            {session.lessonId && (
              <div className="mt-3">
                <SessionProgressBar percent={percent} className="inline-flex" />
              </div>
            )}
            {/* Mobile-only full-width CTA — the desktop version lives up in
                the header row instead. */}
            <SessionCtaButton
              status={status}
              percent={percent}
              lessonLabel={lessonLabel}
              courseUrl={courseUrl}
              variant="secondary"
              className="mt-4 w-full justify-center md:hidden"
            />
          </>
        )}
      </div>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-4 rounded-b-xl bg-white px-5 pb-5 lg:px-6 lg:pb-6">
              {session.liveSession && <LiveSessionBanner liveSession={session.liveSession} />}
              <BuildPreview session={session} knownRole={knownRole} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// A slim horizontal stepper standing in for the old per-level progress
// rings — one segment per level, so the page can show "where am I in the
// whole program" in a single glance instead of stacking every level's full
// content at once. Completed levels and the selected one read dark;
// everything ahead stays light. Clicking a segment jumps to that level.
function LevelTimeline({
  levels,
  selectedIndex,
  onSelect,
  completedSections,
  track,
}: {
  levels: RoadmapLevel[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  completedSections: Set<string>;
  track: CourseTrack | null;
}) {
  return (
    <div className="-m-1 overflow-x-auto">
      <div className="flex items-start p-1">
        {levels.map((level, i) => {
          const percents = level.sessions.map((s) => sessionProgressPercent(s, completedSections, track));
          const trackableCount = level.sessions.filter((s) => s.lessonId).length;
          const complete = trackableCount === level.sessions.length && percents.every((p) => p >= 100);
          const selected = i === selectedIndex;
          return (
            // Fixed column width (not sized to each title) so the circles land
            // evenly spaced regardless of label length, and the connector line
            // lives inside this same column so it always reaches from this
            // circle's edge to the start of the next one, with no gap.
            <div key={level.number} className="relative w-[150px] shrink-0">
              <div className="absolute left-7 right-0 top-3.5 h-px bg-gray-stroke" />
              <button type="button" onClick={() => onSelect(i)} className="relative z-10 flex w-full flex-col items-start gap-2 pr-3 text-left" aria-current={selected}>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition-colors ${
                    complete
                      ? "bg-gray-dark text-white"
                      : selected
                        ? "border-2 border-gray-dark text-gray-dark"
                        : "border-2 border-gray-stroke text-gray-dark"
                  }`}
                >
                  {complete ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M5 12l5 5L20 7" />
                    </svg>
                  ) : (
                    level.number
                  )}
                </span>
                {/* Short "Level N" here, not the full title — that's what
                    already makes this row read as levels rather than a
                    generic stepper, and the full title only needs to appear
                    once, in the heading above this level's lessons. */}
                <span className={`block w-full text-[12px] leading-tight ${selected ? "font-semibold text-gray-dark" : "font-medium text-gray-light"}`}>
                  Level {level.number}
                </span>
              </button>
            </div>
          );
        })}
        <div className="relative h-7 flex-1">
          <div className="absolute left-0 right-0 top-3.5 h-px bg-gray-stroke" />
        </div>
      </div>
    </div>
  );
}

// "featured-timeline-card" variant: same numbered-circle stepper as
// LevelTimeline, but every level gets its own small card below it (not just
// the selected one), each connected to its own circle by a short vertical
// tick — so the whole row reads as one connected timeline-with-cards
// instead of a stepper plus a separate "current level" callout. The
// selected card gets the same black-outline selection treatment as
// LevelCards; unselected ones stay plain-bordered and mutedtext, like the
// timeline's own unselected circles/labels.
function LevelTimelineCards({
  levels,
  selectedIndex,
  onSelect,
  completedSections,
  track,
}: {
  levels: RoadmapLevel[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  completedSections: Set<string>;
  track: CourseTrack | null;
}) {
  return (
    <div className="-m-1 overflow-x-auto">
      <div className="flex items-start gap-3 p-1">
        {levels.map((level, i) => {
          const percents = level.sessions.map((s) => sessionProgressPercent(s, completedSections, track));
          const trackableCount = level.sessions.filter((s) => s.lessonId).length;
          const complete = trackableCount === level.sessions.length && percents.every((p) => p >= 100);
          const selected = i === selectedIndex;
          return (
            <div key={level.number} className="relative w-[200px] shrink-0">
              <div className="absolute left-3.5 right-0 top-3.5 h-px bg-gray-stroke" />
              <button type="button" onClick={() => onSelect(i)} className="relative z-10 flex flex-col items-start gap-2 text-left">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition-colors ${
                    complete
                      ? "bg-gray-dark text-white"
                      : selected
                        ? "border-2 border-gray-dark text-gray-dark"
                        : "border-2 border-gray-stroke text-gray-dark"
                  }`}
                >
                  {complete ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M5 12l5 5L20 7" />
                    </svg>
                  ) : (
                    level.number
                  )}
                </span>
                {/* Short tick linking the circle straight down to the card's
                    top edge — the card sits right underneath it, so this
                    only needs to span the gap-2 between them. */}
                <span aria-hidden className="h-2 w-px bg-gray-stroke" />
                <span
                  className={`flex w-full flex-col gap-0.5 rounded-xl p-3 transition-colors ${
                    selected ? "border-[1.5px] border-gray-dark bg-white" : "border border-gray-stroke bg-white"
                  }`}
                >
                  <span className="text-[14px] font-semibold text-gray-dark">Level {level.number}</span>
                  <span className="line-clamp-2 text-[12px] font-normal leading-tight text-gray-light">{level.title}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// One cover-art color per level, standing in for a real uploaded course
// thumbnail — this prototype has no per-level image assets, but a flat
// color block with the same "AI Builder Program" wordmark + level chip
// reads as a course cover at a glance without needing one.
const LEVEL_ACCENTS: Record<number, string> = {
  1: "bg-[#FFD96F]",
  2: "bg-[#A9C6E8]",
  3: "bg-[#D9CEB5]",
  4: "bg-[#C9A27C]",
};

// Small ring badge overlaid on the cover art instead of a separate bar below
// it — fills clockwise from 12 o'clock as the level progresses, and swaps to
// a solid checkmark once complete (same complete/in-progress split
// SessionProgressBar uses, just a ring instead of a bar).
// The bare ring/checkmark — no positioning or badge chrome of its own, so
// it can sit inline (the breadcrumb layout) as easily as inside the
// absolute-positioned white badge LevelProgressRing wraps it in.
function ProgressRingIcon({
  percent,
  size,
  strokeColor = "#222222",
  trackColor = "rgba(0,0,0,0.15)",
  iconClassName = "text-gray-dark",
}: {
  percent: number;
  size: number;
  strokeColor?: string;
  trackColor?: string;
  // The check (not the ring) is a currentColor icon, so it needs a text-*
  // class rather than a stroke color — a white ring on a dark photo (the
  // banner) wants a white check too, where the default gray would vanish.
  iconClassName?: string;
}) {
  const strokeWidth = size <= 18 ? 2 : 2.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const complete = percent >= 100;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference * (1 - clamped / 100);
  if (complete) return <IconCheck className={`shrink-0 ${iconClassName}`} style={{ width: size * 0.7, height: size * 0.7 }} />;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
      {clamped > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

// Small badge overlaid on the level cards' cover art — white backing circle
// + shadow so it reads against any of the flat level colors, wrapping the
// bare ring above.
function LevelProgressRing({ percent }: { percent: number }) {
  const size = 24;
  return (
    <div className="absolute right-2 top-2 flex items-center justify-center rounded-full bg-white/90 shadow-sm" style={{ width: size, height: size }}>
      <ProgressRingIcon percent={percent} size={size} />
    </div>
  );
}

// A breadcrumb-style level switcher — "Level N" labels in a row, separated
// by chevrons, each with a small progress ring/checkmark instead of a
// generic icon. The selected level reads bold and dark; the rest stay
// muted gray, same current/not-current contrast the other level selectors
// use, just without a card or pill around it.
// A compact pill-tab row in a gray tray — the lightest-weight level
// switcher among the "featured" variants, closer to a simple tab bar than
// a course-card carousel. Scrolls horizontally on its own (no arrow
// buttons) since pills are narrow enough that overflow is rare and a plain
// scroll is enough.
function LevelTabs({
  levels,
  selectedIndex,
  onSelect,
}: {
  levels: RoadmapLevel[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="-m-1 overflow-x-auto">
      <div className="flex w-full gap-1 rounded-full bg-black/[0.04] p-1">
        {levels.map((level, i) => {
          const selected = i === selectedIndex;
          return (
            <button
              key={level.number}
              type="button"
              onClick={() => onSelect(i)}
              aria-current={selected}
              className={`flex-1 whitespace-nowrap rounded-full px-4 py-2 text-center text-[14px] font-medium transition-colors ${
                selected ? "bg-white text-gray-dark shadow-sm" : "text-gray-dark"
              }`}
            >
              Level {level.number}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LevelBreadcrumbs({
  levels,
  selectedIndex,
  onSelect,
  completedSections,
  track,
}: {
  levels: RoadmapLevel[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  completedSections: Set<string>;
  track: CourseTrack | null;
}) {
  return (
    <div className="-m-1 overflow-x-auto">
      <div className="flex items-center gap-2 p-1">
        {levels.map((level, i) => {
          const percents = level.sessions.map((s) => sessionProgressPercent(s, completedSections, track));
          const levelPercent = percents.length ? percents.reduce((a, b) => a + b, 0) / percents.length : 0;
          const selected = i === selectedIndex;
          return (
            <div key={level.number} className="flex shrink-0 items-center gap-2">
              {i > 0 && <IconChevronRight className="size-3.5 shrink-0 text-gray-stroke" />}
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={selected}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[14px] transition-colors ${
                  selected ? "font-semibold text-gray-dark" : "font-medium text-gray-light hover:text-gray-dark"
                }`}
              >
                <ProgressRingIcon percent={levelPercent} size={16} strokeColor={selected ? "#222222" : "#9b9b9b"} />
                Level {level.number}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LevelCoverArt({ level, muted, percent }: { level: RoadmapLevel; muted: boolean; percent: number }) {
  return (
    <div
      className={`relative aspect-[1.91/1] h-20 w-auto shrink-0 self-start overflow-hidden rounded-lg ${LEVEL_ACCENTS[level.number] ?? "bg-gray-stroke"} ${muted ? "grayscale opacity-60" : ""}`}
    >
      <p className="absolute left-2 top-2 text-[10px] font-semibold leading-tight text-black/70">
        AI Builder
        <br />
        Program
      </p>
      <span className="absolute bottom-2 left-2 flex size-4 items-center justify-center rounded-[3px] bg-black/80 text-[9px] font-semibold text-white">
        {level.number}
      </span>
      {percent > 0 && <LevelProgressRing percent={percent} />}
    </div>
  );
}

// Bigger, clickable level cards — the alternative to LevelTimeline's slim
// stepper for the "featured-plain" prototype layout. Same carousel pattern
// as the lesson's own "pick a build" tutorial selector (SuggestedBuildsCarousel
// in src/components/lesson-blocks/ContentBlocks.tsx): a dark-border selected
// card and edge arrow buttons (opacity-faded via `disabled`, not unmounted,
// so they never shift layout) once there are more cards than fit.
function LevelCards({
  levels,
  selectedIndex,
  onSelect,
  completedSections,
  track,
}: {
  levels: RoadmapLevel[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  completedSections: Set<string>;
  track: CourseTrack | null;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  // Whether there's more to scroll in either direction — computed straight
  // from the scroll position itself (with a 1px tolerance for rounding),
  // not from a "page number" derived by dividing scrollLeft by clientWidth.
  // That division undercounts whenever the last page doesn't exactly fill
  // the row (nearly always — e.g. 4 cards that mostly but not quite fit 3
  // at a time), which previously left the "previous" arrow stuck disabled
  // even after scrolling all the way to the end.
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      setAtStart(el.scrollLeft <= 1);
      setAtEnd(el.scrollLeft >= maxScroll - 1);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [levels]);

  const scrollByPage = (dir: 1 | -1) => {
    const el = scrollRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div ref={scrollRef} className="flex gap-3 overflow-x-auto scroll-smooth scroll-pl-1 snap-x snap-mandatory pb-1 scrollbar-hide">
        {levels.map((level, i) => {
          const percents = level.sessions.map((s) => sessionProgressPercent(s, completedSections, track));
          const levelPercent = percents.length ? percents.reduce((a, b) => a + b, 0) / percents.length : 0;
          const selected = i === selectedIndex;
          return (
            <button
              key={level.number}
              type="button"
              onClick={() => onSelect(i)}
              aria-current={selected}
              className={`flex w-[75%] max-w-[230px] shrink-0 snap-start flex-col gap-3 rounded-xl p-3 text-left transition-[colors,box-shadow] sm:w-[calc((100%-1.5rem)/3)] ${
                selected ? "border-[1.5px] border-gray-dark bg-white" : "border border-gray-stroke bg-white hover:shadow-[0_2px_8px_rgba(16,24,40,0.08)]"
              }`}
            >
              <LevelCoverArt level={level} muted={!selected} percent={levelPercent} />
              <div className="flex flex-col gap-1">
                <p className="text-[15px] font-semibold text-gray-dark">Level {level.number}</p>
                <p className="line-clamp-2 text-[14px] font-normal leading-tight text-gray-light">{level.title}</p>
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => scrollByPage(-1)}
        disabled={atStart}
        aria-label="Previous level"
        className="absolute left-0 top-1/2 hidden size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-gray-stroke bg-white shadow-sm transition-colors hover:bg-gray-hover disabled:opacity-0 sm:flex"
      >
        <IconChevronLeft className="size-4 text-gray-dark" />
      </button>
      <button
        type="button"
        onClick={() => scrollByPage(1)}
        disabled={atEnd}
        aria-label="Next level"
        className="absolute right-0 top-1/2 hidden size-9 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full border border-gray-stroke bg-white shadow-sm transition-colors hover:bg-gray-hover disabled:opacity-0 sm:flex"
      >
        <IconChevronRight className="size-4 text-gray-dark" />
      </button>
    </div>
  );
}

// The "start here" lesson, featured at full display-font size instead of
// folded into the accordion list below — live session + build preview move
// into a side column on desktop, matching the project's "my build progress
// matters more than which page I'm on" pitch from the Slack thread, not just
// a bigger title.
function FeaturedHero({
  session,
  status,
  percent,
  levelNumber,
  knownRole,
  completedSections,
  track,
}: {
  session: RoadmapSession;
  status: SessionStatus;
  percent: number;
  // Names the level in the badge itself ("Up Next in Level N") — replaced
  // the separate level-banner/label section above the hero, which read as
  // a redundant, visually heavy way to say the same thing.
  levelNumber: number;
  knownRole: string | null;
  completedSections: Set<string>;
  track: CourseTrack | null;
}) {
  const courseUrl = useSessionCourseUrl(session, completedSections, track);
  const lessonLabel = session.ordinal.replace("Session", "Lesson");
  const clamped = Math.max(0, Math.min(100, percent));
  const badgeText = `Up Next in Level ${levelNumber}`;
  return (
    <div className="flex flex-col gap-6 rounded-2xl border border-gray-stroke bg-white p-6 sm:p-8 lg:flex-row lg:items-start lg:gap-10">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {status !== "completed" && (
          <div className="self-start">
            <Tag text={badgeText} tagColor={TagColor.GREEN} size={TagSize.XS} />
          </div>
        )}
        <div className="flex flex-col gap-3">
          <h2 className="font-serif text-[30px] font-medium leading-[1.15] text-gray-dark sm:text-[34px]">{session.title}</h2>
          <p className="text-[14px] font-medium leading-[1.15] text-gray-light">
            {lessonLabel}
            {session.durationMin && ` · ${session.durationMin} min`}
          </p>
        </div>
        <p className="max-w-[540px] text-[15px] leading-[1.55] text-gray-light">{session.description}</p>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <div className="relative h-1.5 w-full max-w-[280px] overflow-hidden rounded-full bg-gray-stroke">
            <div className="absolute inset-y-0 left-0 rounded-full bg-gray-dark" style={{ width: `${clamped}%` }} />
          </div>
          <span className="text-[13px] font-medium text-gray-light">{Math.round(clamped)}%</span>
          <SessionCtaButton status={status} percent={percent} lessonLabel={lessonLabel} courseUrl={courseUrl} />
        </div>
      </div>

      <div className="flex w-full flex-col gap-3 lg:w-[300px] lg:shrink-0">
        {session.liveSession && <LiveSessionBanner liveSession={session.liveSession} />}
        <BuildPreview session={session} knownRole={knownRole} />
      </div>
    </div>
  );
}

function LevelSessions({
  level,
  knownRole,
  completedSections,
  track,
}: {
  level: RoadmapLevel;
  knownRole: string | null;
  completedSections: Set<string>;
  track: CourseTrack | null;
}) {
  const sessionPercent = level.sessions.map((s) => sessionProgressPercent(s, completedSections, track));
  const sessionDone = sessionPercent.map((p) => p >= 100);
  // "Current" is the first not-yet-done session, by position — sessions
  // aren't gated, so a learner can finish them out of order, but there's
  // still always exactly one called out.
  const firstIncompleteIndex = sessionDone.indexOf(false);
  const statusOf = (i: number): SessionStatus =>
    level.status === "not-started" ? "upcoming" : sessionDone[i] ? "completed" : i === firstIncompleteIndex ? "current" : "upcoming";
  // Only one session open at a time within the "More lessons" list —
  // expanding one closes whichever other one was open. The "current" lesson
  // already gets its own full-size hero above, so nothing here starts
  // expanded.
  const [expandedSession, setExpandedSession] = useState<string | null>(null);
  const toggleSession = (ordinal: string) => setExpandedSession((prev) => (prev === ordinal ? null : ordinal));

  if (level.sessions.length === 0) return null;

  // The featured lesson is whichever one is "current" — the first
  // not-yet-done one — or just the first lesson when the level hasn't
  // started yet (nothing is "current" then).
  const featuredIndex = firstIncompleteIndex === -1 ? 0 : firstIncompleteIndex;
  const featuredSession = level.sessions[featuredIndex];
  const otherSessions = level.sessions.filter((_, i) => i !== featuredIndex);
  const completeCount = sessionDone.filter(Boolean).length;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <FeaturedHero
          session={featuredSession}
          status={statusOf(featuredIndex)}
          percent={sessionPercent[featuredIndex]}
          levelNumber={level.number}
          knownRole={knownRole}
          completedSections={completedSections}
          track={track}
        />
      </div>
      {otherSessions.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-semibold text-gray-dark">More lessons in this level</p>
            <p className="text-[13px] text-gray-light">
              {completeCount} of {level.sessions.length} complete
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            {level.sessions.map((session, i) => {
              if (i === featuredIndex) return null;
              return (
                <SessionRow
                  key={session.ordinal}
                  session={session}
                  status={statusOf(i)}
                  percent={sessionPercent[i]}
                  knownRole={knownRole}
                  expanded={expandedSession === session.ordinal}
                  onToggle={() => toggleSession(session.ordinal)}
                  completedSections={completedSections}
                  track={track}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProgramRoadmap() {
  const { selectedCategory } = useSelectedCategory();
  const knownRole = selectedCategory ? (CATEGORY_TO_ROLE[selectedCategory] ?? null) : null;
  // Read fresh on every mount — matches how ContentViewer itself reads this
  // same store, and this page remounts on navigation back from a lesson.
  const [completedSections] = useState<Set<string>>(loadCompletedSections);
  const [track] = useState<CourseTrack | null>(() => localStorage.getItem(TRACK_STORAGE_KEY) as CourseTrack | null);
  // Default to the first level that isn't fully done yet — same "what's
  // next" logic as a session's own current/upcoming status, just one level
  // up. Only one level's sessions render at a time now; the timeline above
  // is how a learner jumps to a different one.
  const [selectedIndex, setSelectedIndex] = useState<number>(() => {
    const idx = PROGRAM_LEVELS.findIndex((level) => {
      const percents = level.sessions.map((s) => sessionProgressPercent(s, completedSections, track));
      const trackableCount = level.sessions.filter((s) => s.lessonId).length;
      return !(trackableCount === level.sessions.length && percents.every((p) => p >= 100));
    });
    return idx === -1 ? PROGRAM_LEVELS.length - 1 : idx;
  });
  const selectedLevel = PROGRAM_LEVELS[selectedIndex];
  const [levelMenuOpen, setLevelMenuOpen] = useState(false);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(() => {
    try {
      return (localStorage.getItem(LAYOUT_MODE_KEY) as LayoutMode | null) ?? "featured-timeline";
    } catch {
      return "featured-timeline";
    }
  });
  const [prototypeOptionsOpen, setPrototypeOptionsOpen] = useState(false);
  const setLayoutModeOption = (next: LayoutMode) => {
    setLayoutMode(next);
    try {
      localStorage.setItem(LAYOUT_MODE_KEY, next);
    } catch {
      // ignore — prototype-only persistence
    }
  };

  // The floating level switcher below should only appear once the learner
  // has scrolled the big title out of view — it's redundant while that
  // title's still on screen. "-61px" on the root shrinks the observed
  // viewport by the top nav's own height, so this flips right as the title
  // passes behind the nav instead of while it's still technically visible
  // underneath it.
  const titleRef = useRef<HTMLDivElement>(null);
  const [titleScrolledPast, setTitleScrolledPast] = useState(false);
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setTitleScrolledPast(!entry.isIntersecting);
        if (entry.isIntersecting) setLevelMenuOpen(false);
      },
      { rootMargin: "-61px 0px 0px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-61px)] max-w-[980px] flex-col gap-10 px-4 pb-[100px] pt-16 sm:px-6">
      <div className="flex flex-col gap-7">
        {layoutMode === "featured-timeline" ? (
          <LevelTimeline
            levels={PROGRAM_LEVELS}
            selectedIndex={selectedIndex}
            onSelect={setSelectedIndex}
            completedSections={completedSections}
            track={track}
          />
        ) : layoutMode === "featured-timeline-card" ? (
          <LevelTimelineCards
            levels={PROGRAM_LEVELS}
            selectedIndex={selectedIndex}
            onSelect={setSelectedIndex}
            completedSections={completedSections}
            track={track}
          />
        ) : layoutMode === "featured-tabs" ? (
          <LevelTabs levels={PROGRAM_LEVELS} selectedIndex={selectedIndex} onSelect={setSelectedIndex} />
        ) : layoutMode === "featured-breadcrumbs" ? (
          <LevelBreadcrumbs
            levels={PROGRAM_LEVELS}
            selectedIndex={selectedIndex}
            onSelect={setSelectedIndex}
            completedSections={completedSections}
            track={track}
          />
        ) : (
          <LevelCards
            levels={PROGRAM_LEVELS}
            selectedIndex={selectedIndex}
            onSelect={setSelectedIndex}
            completedSections={completedSections}
            track={track}
          />
        )}
        {/* "featured-timeline" shows the level itself as a banner — "My
            Roadmap" already lives on the nav item that got you here, so
            repeating it as page copy was a second, redundant display-font
            heading competing with this one. It follows the timeline (the
            program-wide progress indicator) instead of leading it, so the
            overview reads before the detail. Same card shape/padding as the
            featured-lesson hero below it (rounded-2xl, p-6 sm:p-8), just
            larger and on a light blue-to-green brand gradient instead of a
            plain white card. The other layouts show the title elsewhere
            instead (the selected level card, or a label above the hero) —
            the ref stays mounted either
            way (absolute + zero footprint, rather than left out of the flex
            flow's own gap) so the floating "Level N" indicator's scroll
            trigger doesn't move or leave dead space behind it. */}
        <div ref={titleRef} className={layoutMode === "featured-timeline" ? undefined : "absolute"}>
          {layoutMode === "featured-timeline" && (
            <div className="rounded-2xl bg-gradient-to-br from-leland-blue-light to-leland-success-light p-6 sm:p-8">
              <h1 className="font-serif text-[36px] font-medium leading-[1.1] text-gray-dark sm:text-[46px]">Level {selectedLevel.number}</h1>
              <p className="mt-2 text-[16px] font-medium leading-tight text-gray-dark">{selectedLevel.title}</p>
            </div>
          )}
        </div>
      </div>

      {/* Floating, not part of the document flow — it only ever appears once
          the title above has scrolled past (see the observer above), so it
          never needs to reserve layout space of its own, and showing/hiding
          it never shifts the content underneath. Docked just below the 61px
          top nav (same anchor the sidebar itself uses). An opaque band (not
          a bare floating chip) so it cleanly covers whatever lesson card has
          scrolled up underneath instead of visibly overlapping it — solid
          through the button, then fading out over the extra pb-16 of height
          below it, instead of cutting off right at the button's own edge.
          A compact "Level N" indicator rather than a repeat of the title
          above, so it doesn't compete with the H1 for display-font
          hierarchy. Still doubles as the level switcher via the same
          dropdown-menu pattern as FilterDropdown
          (src/pages/b2b/B2BOverviewV2.tsx) rather than a native select. */}
      <div
        className={`pointer-events-none fixed inset-x-0 top-14 z-20 bg-gradient-to-b from-[#F9F8F3] via-[#F9F8F3] via-40% to-transparent pb-6 transition-opacity duration-150 md:top-[61px] md:left-[264px] ${titleScrolledPast ? "opacity-100" : "opacity-0"}`}
        aria-hidden={!titleScrolledPast}
      >
        <div className={`mx-auto max-w-[980px] px-4 py-4 sm:px-6 ${titleScrolledPast ? "pointer-events-auto" : ""}`}>
          <div className="relative md:inline-block">
            {/* Full-width on mobile, content-hugging and left-aligned on
                desktop — either way it names the level, not just its
                number, with the name in a lighter weight/color so "Level N"
                still reads as the primary label. */}
            <button
              type="button"
              onClick={() => setLevelMenuOpen((v) => !v)}
              aria-expanded={levelMenuOpen}
              tabIndex={titleScrolledPast ? 0 : -1}
              className="flex w-full items-center justify-between gap-2 rounded-full border border-gray-stroke bg-white px-5 py-3 text-left text-[14px] font-semibold text-gray-dark shadow-[0px_4px_8px_-2px_rgba(16,24,40,0.10),0px_2px_4px_-2px_rgba(16,24,40,0.06)] md:w-auto md:justify-start"
            >
              <span>
                Level {selectedLevel.number}
                <span className="font-normal text-gray-light"> · {selectedLevel.title}</span>
              </span>
              <Chevron expanded={levelMenuOpen} className="shrink-0" />
            </button>
            {levelMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setLevelMenuOpen(false)} />
                <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-xl border border-gray-stroke bg-white p-1.5 shadow-lg md:right-auto md:w-max md:min-w-[260px] md:max-w-[320px]">
                  {PROGRAM_LEVELS.map((level, i) => (
                    <button
                      key={level.number}
                      type="button"
                      onClick={() => {
                        setSelectedIndex(i);
                        setLevelMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[14px] font-medium text-gray-dark hover:bg-gray-hover"
                    >
                      <span>
                        Level {level.number}: {level.title}
                      </span>
                      {i === selectedIndex && (
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
                          <polyline points="3 8.5 6.5 12 13 4.5" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <LevelSessions key={selectedLevel.number} level={selectedLevel} knownRole={knownRole} completedSections={completedSections} track={track} />
      </div>

      {/* Prototype-only control, not part of the product UI — same
          bottom-left "..." pattern as ProgramHub.tsx and ContentViewer.tsx. */}
      <button
        type="button"
        onClick={() => setPrototypeOptionsOpen(true)}
        aria-label="Prototype options"
        className="fixed bottom-20 left-4 z-50 flex items-center justify-center rounded-full border border-gray-stroke bg-white p-2.5 shadow-sm hover:bg-gray-hover md:bottom-4"
      >
        <IconDotsHorizontal className="size-4 text-gray-light" />
      </button>
      <Modal open={prototypeOptionsOpen} onOpenChange={setPrototypeOptionsOpen}>
        <ModalContent size={ModalSize.SMALL}>
          <div className="flex flex-col gap-4 p-6">
            <h2 className="text-[18px] font-semibold text-gray-dark">Prototype options</h2>
            <div className="flex flex-col gap-1.5">
              <span className="text-[14px] font-medium text-gray-dark">Level/session layout</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { value: "featured-plain", label: "Plain" },
                    { value: "featured-tabs", label: "Tabs" },
                    { value: "featured-timeline", label: "Timeline" },
                    { value: "featured-breadcrumbs", label: "Breadcrumbs" },
                    { value: "featured-timeline-card", label: "Timeline card" },
                  ] as { value: LayoutMode; label: string }[]
                ).map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => setLayoutModeOption(o.value)}
                    className={`rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      layoutMode === o.value ? "border-gray-dark bg-gray-dark text-white" : "border-gray-stroke bg-white text-gray-dark hover:bg-gray-hover"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </ModalContent>
      </Modal>
    </div>
  );
}
