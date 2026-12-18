import type { ReactNode } from "react";
import { ArcMeter, Meter, PrincipleIcon } from "../AssessmentPlan";

// The company's score on each of the nine principles. Same numbers the source
// report renders; the key is the one its breakdown panel is filed under.
const PRINCIPLES = [
  {
    key: "opportunity_awareness",
    icon: "p4",
    title: "Opportunity awareness",
    question:
      "Are we identifying what AI should take off our plates and knowing when to turn to it?",
    score: 4.3,
  },
  {
    key: "workflow_integration",
    icon: "p1",
    title: "Workflow integration",
    question:
      "Is AI applied to real work across the core parts of each person's job?",
    score: 4.0,
  },
  {
    key: "delegation_depth",
    icon: "p2",
    title: "Delegation depth",
    question:
      "How deep does our utilization of AI go, from simple one-off questions to automating recurring work?",
    score: 4.1,
  },
  {
    key: "output_judgement",
    icon: "p3",
    title: "Output judgement",
    question:
      "Are we effective at critically evaluating the quality of what AI gives us, and do we take full ownership of its output?",
    score: 3.9,
  },
  {
    key: "compounding_impact",
    icon: "p5",
    title: "Compounding impact",
    question:
      "Is AI taking the labour-intensive work so our people can focus on what needs them, and expanding what we can accomplish?",
    score: 3.9,
  },
  {
    key: "strategic_clarity",
    icon: "strategy",
    title: "Strategic clarity",
    question:
      "Do our people understand how AI adoption and AI fluency align with our company strategy?",
    score: 3.7,
  },
  {
    key: "infrastructure_readiness",
    icon: "infra",
    title: "Infrastructure readiness",
    question:
      "Do our people have the tools, access, time and support to use AI effectively?",
    score: 3.5,
  },
  {
    key: "shared_learning",
    icon: "sharing",
    title: "Shared learning",
    question:
      "As best practices emerge, do they spread so others can reuse them and build on them?",
    score: 3.2,
  },
  {
    key: "responsible_use",
    icon: "p6",
    title: "Responsible use",
    question:
      "Do we use AI safely and compliantly within our policies, and feel confident doing it?",
    score: 3.0,
  },
];

// The dial's five stages, for its hover states: the score range, what the
// stage means, and how many of the 41 people sit there. Taken from the source
// report's gauge.
const STAGES = [
  {
    name: "Exploring",
    range: "1.00–1.99",
    body: "AI is used for the odd thing; the core of the work hasn’t met it yet.",
    count: 0,
  },
  {
    name: "Experimenting",
    range: "2.00–2.99",
    body: "AI is tried and used for small things; the core of the work is still manual.",
    count: 3,
  },
  {
    name: "Applying",
    range: "3.00–3.99",
    body: "AI is used routinely, mostly by hand; the next step is depth and ownership.",
    count: 16,
  },
  {
    name: "Automating",
    range: "4.00–4.49",
    body: "AI is a regular part of the real work and people have started to delegate to it.",
    count: 16,
    here: true,
  },
  {
    name: "Building",
    range: "4.50–5.00",
    body: "AI is woven into the core work, runs parts of it, and the results are tracked.",
    count: 6,
  },
];

// One invisible, slightly wider arc over each of the dial's five segments. The
// report's tooltip script shows data-tt-v / data-tt on hover and focus.
function DialHovers() {
  const r = 92.5; // the dial's centreline: (200 - 15) / 2
  const at = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(100 - r * Math.cos(a)).toFixed(2)} ${(100 - r * Math.sin(a)).toFixed(2)}`;
  };
  return (
    <svg
      viewBox="0 0 200 100"
      className="lv-fill-gauge absolute inset-0 h-full w-full overflow-visible"
      data-chart=""
    >
      {STAGES.map((st, i) => {
        const said = `${st.body} · ${st.count} of 41 placed here${st.here ? " · The company is here" : ""}`;
        return (
          <path
            key={st.name}
            d={`M ${at(i * 36 + 0.5)} A ${r} ${r} 0 0 1 ${at((i + 1) * 36 - 0.5)}`}
            fill="none"
            stroke="transparent"
            strokeWidth={26}
            className="lv-dial-seg"
            role="img"
            aria-label={`${st.name} · ${st.range}, ${said}`}
            data-tt-v={`${st.name} · ${st.range}`}
            data-tt={said}
            tabIndex={0}
          />
        );
      })}
    </svg>
  );
}

// The Overview's scorecard: the company score and the nine principles in one
// card, laid out like "Your Scorecard" on the individual assessment. The
// data-* hooks are the ones the report's breakdown script looks for; `children`
// is the generated breakdown panel, which that script moves into the grid.
export function OrgScorecard({ children }: { children: ReactNode }) {
  return (
    <div className="os-card flex flex-col gap-7 rounded-2xl border border-gray-stroke bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-8">
        <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-2">
          <h2 className="os-title" data-hero-headline="">
            Your organization today
          </h2>
          <p className="max-w-[560px] text-[16px] leading-[1.5] text-gray-light">
            Average score across nine AI-native operating principles, from the
            32 people who finished.
          </p>
        </div>
        <div className="flex flex-[0_1_240px] flex-col items-end gap-2">
          <div className="relative h-[100px] w-[200px]">
            <ArcMeter
              score={4.0}
              size={200}
              thickness={15}
              gap={4}
              corner={2}
              color="#ffd96f"
            />
            <DialHovers />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center">
              <div className="flex items-baseline gap-1">
                <span className="font-serif text-[32px] font-medium leading-none text-gray-dark">
                  4.0
                </span>
                <span className="text-[14px] text-[#767676]">/ 5</span>
              </div>
              <span className="text-[14px] leading-[1.45] text-gray-light">
                Automating
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4" data-nine-grid="">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <div
              key={p.key}
              className="os-tile flex cursor-pointer flex-col gap-2 rounded-2xl bg-gray-hover p-5"
              data-nine-card={p.key}
              data-spread-card={p.key}
            >
              <div className="pb-2">
                <PrincipleIcon id={p.icon} size={28} />
              </div>
              <span className="os-name text-[15px] leading-[1.35] text-gray-dark">
                {p.title}
              </span>
              <span className="text-[13px] leading-[1.45] text-gray-light">
                {p.question}
              </span>
              <div className="mt-auto flex items-baseline justify-between pt-1.5">
                <span className="text-[16px] font-semibold leading-[1.5] text-gray-dark">
                  {p.score.toFixed(1)}
                  <span className="text-[12px] font-normal text-[#767676]">
                    /5
                  </span>
                </span>
                <button
                  type="button"
                  className="text-[12px] leading-[1.5] text-gray-dark underline hover:text-gray-light"
                  aria-expanded="false"
                  aria-controls="nine-spread"
                  data-spread-open={p.key}
                >
                  See breakdown
                </button>
              </div>
              <Meter score={p.score} />
            </div>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}
