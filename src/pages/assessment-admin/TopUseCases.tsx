// "Your top use cases": the things AI is used for most across the company,
// the same kind of work areas the individual assessment lists under Workflow
// integration. A row of department filters, then a two-column grid of cards
// in the style of the individual page's "Suggestions to improve" cards, each
// with its area's icon, a one-line headline and a line of context. Sample data, most common first.
import { useState } from "react";
import directionIcon from "../../assets/icons/Arrow, Location, Direction.svg?raw";
import barChartIcon from "../../assets/icons/bar-chart.svg?raw";
import metricsIcon from "../../assets/icons/Business, Chart.7.svg?raw";
import calendarIcon from "../../assets/icons/calendar.svg?raw";
import chartIcon from "../../assets/icons/chart.svg?raw";
import checkBadgeIcon from "../../assets/icons/checkmark-badge.svg?raw";
import codeIcon from "../../assets/icons/code.svg?raw";
import commentsIcon from "../../assets/icons/comments.svg?raw";
import cursorIcon from "../../assets/icons/cursor-click-select.1.svg?raw";
import documentIcon from "../../assets/icons/document.svg?raw";
import eyeIcon from "../../assets/icons/eye.svg?raw";
import hashtagIcon from "../../assets/icons/hashtag-square.svg?raw";
import imageIcon from "../../assets/icons/image.svg?raw";
import layoutIcon from "../../assets/icons/layout-grid.svg?raw";
import listIcon from "../../assets/icons/list-checkmark.svg?raw";
import mailIcon from "../../assets/icons/mail.svg?raw";
import supportIcon from "../../assets/icons/message-chat-question-support.svg?raw";
import presentationIcon from "../../assets/icons/presentation-board-text-chart-graph.svg?raw";
import searchIcon from "../../assets/icons/search.svg?raw";
import shapesIcon from "../../assets/icons/shapes.svg?raw";
import shieldIcon from "../../assets/icons/shield-light.svg?raw";
import targetIcon from "../../assets/icons/Target.1.svg?raw";
import textIcon from "../../assets/icons/text.svg?raw";
import toolsIcon from "../../assets/icons/tools-wrench-ruler.svg?raw";
import usersIcon from "../../assets/icons/users.svg?raw";
import writeIcon from "../../assets/icons/write.svg?raw";
import { Button } from "../../components/Button";
import { CardFooter, CheckBadge, InlineIcon } from "../AssessmentPlan";
import { Avatar } from "./Avatar";
import { DetailsLink } from "./TabPreviews";

type UseCase = { text: string; body: string; icon: string };

const USE_CASES: { dept: string; items: UseCase[] }[] = [
  {
    dept: "All",
    items: [
      {
        text: "Writing code",
        body: "Shipping features, fixing bugs and reviewing pull requests with a coding agent.",
        icon: codeIcon,
      },
      {
        text: "Writing and editing docs",
        body: "First drafts of specs, briefs and memos, then tightening them before they go out.",
        icon: writeIcon,
      },
      {
        text: "Email and messages",
        body: "Drafting replies, summarizing long threads and adjusting tone for the audience.",
        icon: mailIcon,
      },
      {
        text: "Data and analysis",
        body: "Writing SQL, cleaning spreadsheets and explaining what moved in a metric.",
        icon: metricsIcon,
      },
      {
        text: "Research and summaries",
        body: "Getting up to speed on a market, competitor or topic, with sources pulled together.",
        icon: searchIcon,
      },
      {
        text: "Creating presentations",
        body: "Turning an outline or doc into slides for all-hands, reviews and customer pitches.",
        icon: presentationIcon,
      },
      {
        text: "Meeting notes",
        body: "Summarizing calls into decisions and owners, and drafting the follow-up note.",
        icon: commentsIcon,
      },
      {
        text: "Prototyping",
        body: "Building a clickable version of an idea in hours to test it before it's scoped.",
        icon: cursorIcon,
      },
      {
        text: "Roadmap planning",
        body: "Pressure-testing trade-offs and turning feedback into a ranked list of bets.",
        icon: directionIcon,
      },
      {
        text: "Customer support",
        body: "Drafting replies to common questions from past answers and the help docs.",
        icon: supportIcon,
      },
    ],
  },
  {
    dept: "Engineering",
    items: [
      {
        text: "Writing code",
        body: "Building features and refactors with Claude Code or Codex doing most of the typing.",
        icon: codeIcon,
      },
      {
        text: "Code review",
        body: "A first pass on pull requests that catches bugs and style issues before a person looks.",
        icon: checkBadgeIcon,
      },
      {
        text: "Debugging and incidents",
        body: "Reading logs and stack traces to find a root cause, and drafting the postmortem.",
        icon: toolsIcon,
      },
      {
        text: "Writing tests",
        body: "Generating unit and integration tests, especially for older code with no coverage.",
        icon: listIcon,
      },
      {
        text: "Technical docs",
        body: "Keeping READMEs, API references and runbooks in step with the code.",
        icon: documentIcon,
      },
      {
        text: "Architecture docs",
        body: "Comparing approaches and drafting the design doc before a build starts.",
        icon: layoutIcon,
      },
    ],
  },
  {
    dept: "Product",
    items: [
      {
        text: "Prototyping",
        body: "Building a working version of a feature to put in front of users before engineering starts.",
        icon: cursorIcon,
      },
      {
        text: "PRDs and specs",
        body: "Drafting requirements from notes and research, then checking them for gaps.",
        icon: writeIcon,
      },
      {
        text: "Roadmap planning",
        body: "Weighing trade-offs and arguing the other side of a prioritization call.",
        icon: directionIcon,
      },
      {
        text: "User research",
        body: "Synthesizing interview transcripts into themes, quotes and open questions.",
        icon: searchIcon,
      },
      {
        text: "Data and analysis",
        body: "Pulling the numbers behind a decision without waiting on an analyst.",
        icon: metricsIcon,
      },
      {
        text: "Stakeholder updates",
        body: "Writing status updates and tailoring the same message for execs, sales and engineering.",
        icon: usersIcon,
      },
    ],
  },
  {
    dept: "Growth",
    items: [
      {
        text: "Ad and landing copy",
        body: "Writing and testing many variations of headlines and body copy per audience.",
        icon: textIcon,
      },
      {
        text: "Campaign analysis",
        body: "Reading results across channels and explaining what drove a change in performance.",
        icon: barChartIcon,
      },
      {
        text: "SEO research",
        body: "Finding keyword gaps, outlining articles and refreshing pages that have slipped.",
        icon: searchIcon,
      },
      {
        text: "Experiment design",
        body: "Framing a hypothesis, sizing the test and writing up what the result means.",
        icon: targetIcon,
      },
      {
        text: "Email campaigns",
        body: "Drafting lifecycle and promotional emails, with subject lines to test.",
        icon: mailIcon,
      },
      {
        text: "Creative concepts",
        body: "Generating angles, hooks and visual directions before a brief goes to design.",
        icon: imageIcon,
      },
    ],
  },
  {
    dept: "Sales",
    items: [
      {
        text: "Account research",
        body: "A one-page brief on a company, its priorities and the people on the call.",
        icon: searchIcon,
      },
      {
        text: "Outreach emails",
        body: "Personalized first touches and follow-ups written from the account's own context.",
        icon: mailIcon,
      },
      {
        text: "Call prep and notes",
        body: "Talking points before a call, and a summary with next steps after it.",
        icon: commentsIcon,
      },
      {
        text: "Proposals and decks",
        body: "Tailoring a standard proposal or deck to a specific buyer's problem.",
        icon: presentationIcon,
      },
      {
        text: "CRM updates",
        body: "Turning call notes into clean fields, next steps and stage changes.",
        icon: listIcon,
      },
      {
        text: "Forecasting",
        body: "Checking pipeline for deals at risk and pressure-testing the quarter's number.",
        icon: chartIcon,
      },
    ],
  },
  {
    dept: "Community",
    items: [
      {
        text: "Member support",
        body: "Drafting answers to common questions, using past replies and the help docs.",
        icon: supportIcon,
      },
      {
        text: "Event planning",
        body: "Run-of-show documents, speaker briefs and the reminder emails around an event.",
        icon: calendarIcon,
      },
      {
        text: "Content moderation",
        body: "Flagging posts that need a second look and drafting a response to the member.",
        icon: shieldIcon,
      },
      {
        text: "Newsletters",
        body: "Pulling the week's highlights into a draft the team edits and sends.",
        icon: mailIcon,
      },
      {
        text: "Community insights",
        body: "Summarizing what members are asking about and where they get stuck.",
        icon: barChartIcon,
      },
      {
        text: "Social posts",
        body: "Turning a long piece of content into posts sized for each channel.",
        icon: hashtagIcon,
      },
    ],
  },
  {
    dept: "Design",
    items: [
      {
        text: "Concept exploration",
        body: "Generating many directions quickly before committing to one.",
        icon: shapesIcon,
      },
      {
        text: "Prototyping",
        body: "Building interactive prototypes in code to test a flow with real behaviour.",
        icon: cursorIcon,
      },
      {
        text: "UX copy",
        body: "Writing and tightening labels, empty states and error messages.",
        icon: textIcon,
      },
      {
        text: "Image generation",
        body: "Placeholder art, mood boards and illustration drafts for early mocks.",
        icon: imageIcon,
      },
      {
        text: "Design critique",
        body: "A second opinion on hierarchy, spacing and accessibility before review.",
        icon: eyeIcon,
      },
      {
        text: "Research synthesis",
        body: "Grouping interview and survey notes into themes and design implications.",
        icon: searchIcon,
      },
    ],
  },
];

// What each team could be using AI for next: recurring work that is still done by
// hand, and the more automated version of what people already do. Sample data.
const POTENTIAL: Record<string, UseCase[]> = {
  All: [
    {
      text: "Automated weekly reporting",
      body: "An agent that pulls the numbers and drafts each team's weekly update on a schedule.",
      icon: metricsIcon,
    },
    {
      text: "Shared team skills",
      body: "Reusable skills for recurring work, so one person's good setup works for everyone.",
      icon: shapesIcon,
    },
    {
      text: "Internal knowledge Q&A",
      body: "An assistant that answers from your docs, wikis and past decisions.",
      icon: searchIcon,
    },
    {
      text: "Meeting prep on autopilot",
      body: "A brief before every recurring meeting: what changed, open items and decisions due.",
      icon: calendarIcon,
    },
    {
      text: "Onboarding new hires",
      body: "A guided first month that answers questions and points to the right docs and people.",
      icon: usersIcon,
    },
    {
      text: "Quality checks before sending",
      body: "A standard review pass on docs and emails before they leave the team.",
      icon: checkBadgeIcon,
    },
  ],
  Engineering: [
    {
      text: "Background coding agents",
      body: "Agents that pick up well-scoped tickets and open pull requests without supervision.",
      icon: codeIcon,
    },
    {
      text: "Automated dependency upgrades",
      body: "Scheduled runs that bump versions, fix what breaks and open a pull request.",
      icon: toolsIcon,
    },
    {
      text: "On-call triage",
      body: "An agent that reads the alert, checks recent deploys and suggests a likely cause.",
      icon: shieldIcon,
    },
    {
      text: "Flaky test cleanup",
      body: "Finding unstable tests, working out why they fail and proposing fixes.",
      icon: listIcon,
    },
    {
      text: "Migration at scale",
      body: "Splitting a large refactor across many agents working in parallel.",
      icon: layoutIcon,
    },
    {
      text: "Release notes",
      body: "Changelogs written from merged pull requests, for both customers and the team.",
      icon: documentIcon,
    },
  ],
  Product: [
    {
      text: "Feedback triage",
      body: "An agent that tags incoming feedback, groups it by theme and flags what is new.",
      icon: commentsIcon,
    },
    {
      text: "Weekly metrics review",
      body: "A scheduled summary of what moved, why, and what deserves a closer look.",
      icon: metricsIcon,
    },
    {
      text: "Competitive monitoring",
      body: "A standing watch on competitor launches and pricing, summarized weekly.",
      icon: eyeIcon,
    },
    {
      text: "Spec review",
      body: "A check on every spec for missing edge cases, unclear scope and open questions.",
      icon: checkBadgeIcon,
    },
    {
      text: "Launch planning",
      body: "Checklists, timelines and comms drafted from the spec for each launch.",
      icon: calendarIcon,
    },
    {
      text: "Customer interview prep",
      body: "A discussion guide tailored to each customer from their account history.",
      icon: usersIcon,
    },
  ],
  Growth: [
    {
      text: "Always-on creative testing",
      body: "New ad variations generated and queued each week from what performed last week.",
      icon: imageIcon,
    },
    {
      text: "Automated performance reports",
      body: "A daily read on spend and results across channels, with anomalies flagged.",
      icon: barChartIcon,
    },
    {
      text: "Landing pages at scale",
      body: "A page per audience or keyword, built from one template and a brief.",
      icon: layoutIcon,
    },
    {
      text: "Content refresh",
      body: "An agent that finds pages losing traffic and drafts the update.",
      icon: writeIcon,
    },
    {
      text: "Lead scoring",
      body: "Ranking new sign-ups by fit and intent so follow-up goes to the right people first.",
      icon: targetIcon,
    },
    {
      text: "Audience research",
      body: "Regular summaries of what your audience is asking about in public channels.",
      icon: searchIcon,
    },
  ],
  Sales: [
    {
      text: "Pipeline hygiene",
      body: "An agent that finds stale deals and missing fields, then nudges the owner.",
      icon: listIcon,
    },
    {
      text: "Automatic call follow-ups",
      body: "A recap email and CRM update drafted the moment a call ends.",
      icon: mailIcon,
    },
    {
      text: "Deal coaching",
      body: "A review of each open deal against your playbook, with the gaps named.",
      icon: targetIcon,
    },
    {
      text: "RFP responses",
      body: "First drafts of questionnaires and RFPs from your library of past answers.",
      icon: documentIcon,
    },
    {
      text: "Account planning",
      body: "A refreshed plan per account each quarter, built from usage and news.",
      icon: directionIcon,
    },
    {
      text: "Win and loss analysis",
      body: "Patterns across closed deals, pulled from call notes and CRM history.",
      icon: chartIcon,
    },
  ],
  Community: [
    {
      text: "First-line member support",
      body: "An assistant that answers routine questions and hands off the rest with context.",
      icon: supportIcon,
    },
    {
      text: "Member matching",
      body: "Suggested introductions between members with shared goals or backgrounds.",
      icon: usersIcon,
    },
    {
      text: "Event follow-ups",
      body: "Recaps, recordings and personalized next steps sent after each event.",
      icon: calendarIcon,
    },
    {
      text: "Engagement alerts",
      body: "A weekly list of members who have gone quiet, with a suggested reason to reach out.",
      icon: barChartIcon,
    },
    {
      text: "Content repurposing",
      body: "Every event and long post turned into clips, summaries and social posts.",
      icon: hashtagIcon,
    },
    {
      text: "Feedback synthesis",
      body: "Themes from member comments and surveys, sent to product each month.",
      icon: commentsIcon,
    },
  ],
  Design: [
    {
      text: "Design system upkeep",
      body: "An agent that finds components drifting from the system and proposes fixes.",
      icon: layoutIcon,
    },
    {
      text: "Design to code",
      body: "Handing a finished design to an agent that builds it against your components.",
      icon: codeIcon,
    },
    {
      text: "Accessibility audits",
      body: "A check on contrast, focus order and labels on every new screen.",
      icon: eyeIcon,
    },
    {
      text: "Usability test synthesis",
      body: "Session recordings turned into findings, clips and a ranked list of issues.",
      icon: searchIcon,
    },
    {
      text: "Asset production",
      body: "Sized and exported variations of an approved design for every placement.",
      icon: imageIcon,
    },
    {
      text: "Copy consistency",
      body: "A pass across the product for tone and terms that have drifted apart.",
      icon: textIcon,
    },
  ],
};

// The row of department filters.
function DeptTags({
  depts,
  dept,
  onPick,
}: {
  depts: string[];
  dept: string;
  onPick: (d: string) => void;
}) {
  return (
    <div
      className="mb-2 flex flex-wrap gap-2"
      role="group"
      aria-label="Department"
    >
      {depts.map((d) => (
        <Button
          key={d}
          size="sm"
          variant="outline"
          rounded="rounded-full"
          className="uc-tag"
          aria-pressed={d === dept}
          onClick={() => onPick(d)}
        >
          {d}
        </Button>
      ))}
    </div>
  );
}

// Who does a use case today: three faces and a count. Sample data, picked by
// the card's position so each card shows a different trio, and the counts fall
// as the list goes on (most common first).
const FACES = [
  "Imani Bekele",
  "Selin Kaya",
  "Tariq Suleiman",
  "Jonas Whitfield",
  "Priya Raman",
  "Mateo Okafor",
  "Caleb Stroud",
  "Kofi Mensah",
  "Mira Castell",
  "Zoe Abernathy",
  "Noor Haddad",
  "Desmond Ashby",
];
const COUNTS = {
  company: [29, 26, 24, 21, 18, 15, 13, 11],
  team: [9, 8, 6, 5, 4, 3],
};
type Doers = { faces: typeof FACES; total: number };
function doers(dept: string, i: number): Doers {
  const start = (USE_CASES.findIndex((d) => d.dept === dept) * 5 + i * 3) % 12;
  return {
    faces: [0, 1, 2].map((k) => FACES[(start + k) % 12]),
    total: (dept === "All" ? COUNTS.company : COUNTS.team)[i],
  };
}

function Facepile({ faces, total }: Doers) {
  const others = total - 2;
  return (
    <span className="mt-1.5 flex items-center gap-1.5 text-[12px] leading-[1.3] text-[#767676]">
      <span className="flex shrink-0 -space-x-1.5">
        {faces.map((name) => (
          <Avatar
            key={name}
            name={name}
            size={18}
            className="ring-[1.5px] ring-white"
          />
        ))}
      </span>
      <span className="truncate">
        {faces[0].split(" ")[0]}, {faces[1].split(" ")[0]} and {others} others
      </span>
    </span>
  );
}

// One use case, as a row: the area's icon, a headline with a line of context,
// and, with `done` set, a checkbox at the right (ticked
// for work AI already does, empty for work it could take on).
function UseCaseCard({
  item,
  done,
  people,
}: {
  item: UseCase;
  done?: boolean;
  people?: Doers;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-gray-stroke bg-white p-4 shadow-[0px_1px_2px_rgba(16,24,40,0.06)]">
      <span className="flex h-5 w-5 shrink-0 text-gray-dark">
        <InlineIcon svg={item.icon} className="h-5 w-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="uc-title truncate leading-[1.35] text-gray-dark">
          {item.text}
        </span>
        <span className="text-[14px] font-normal leading-[1.4] text-gray-light">
          {item.body}
        </span>
        {people && <Facepile {...people} />}
      </span>
      {done === true && (
        <span className="shrink-0">
          <CheckBadge size={20} />
        </span>
      )}
      {done === false && (
        // The same dashed ring as the unticked rows under Output judgement.
        <svg
          width="20"
          height="20"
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
            pathLength={48}
            strokeDasharray="2.3 2.5"
          />
        </svg>
      )}
    </div>
  );
}

const grid = "grid grid-cols-1 gap-3 sm:grid-cols-2";

const CURRENT: Record<string, UseCase[]> = Object.fromEntries(
  USE_CASES.map((d) => [d.dept, d.items]),
);
// The most "current" use cases the Summary shows before the potential ones.
const MAX_CURRENT = 6;

// Summary tab: up to six things people already use AI for, ticked off, then
// the ones it could take on next, unticked and fading out into the plan.
export function TopUseCases() {
  const [dept, setDept] = useState("All");
  return (
    <section id="use-cases" className="sec">
      <div className="flex flex-col gap-1.5">
        <h2 className="sec-h">Your top use cases</h2>
        <p>What your people use AI for most, most common first.</p>
      </div>
      <div className="flex flex-col gap-4">
        <DeptTags depts={Object.keys(CURRENT)} dept={dept} onPick={setDept} />
        <div className={grid}>
          {CURRENT[dept].slice(0, MAX_CURRENT).map((it, i) => (
            <UseCaseCard key={it.text} item={it} done people={doers(dept, i)} />
          ))}
        </div>
        <div className="flex items-center gap-4 py-2">
          <span className="h-px flex-1 bg-gray-stroke" />
          <span className="text-[12px] font-semibold uppercase leading-none tracking-[0.08em] text-[#767676]">
            Potential use cases
          </span>
          <span className="h-px flex-1 bg-gray-stroke" />
        </div>
        <div className="relative">
          <div className={grid}>
            {POTENTIAL[dept].map((it) => (
              <UseCaseCard key={it.text} item={it} done={false} />
            ))}
          </div>
          {/* The list runs on in the plan: fade it out toward the bottom. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[200px] bg-gradient-to-b from-transparent to-white" />
        </div>
      </div>
      <CardFooter>
        {/* Filtered to one department, the button leads to that department's
            page; otherwise to the plan. */}
        {dept === "All" ? (
          <DetailsLink to="plan">See your recommendations</DetailsLink>
        ) : (
          <DetailsLink to={`departments?dept=${dept.toLowerCase()}`}>
            See more about {dept}
          </DetailsLink>
        )}
      </CardFooter>
    </section>
  );
}

// Your plan tab: what AI could take on next.
export function PotentialUseCases() {
  const [dept, setDept] = useState("All");
  return (
    <section id="potential-use-cases" className="sec">
      <div className="flex flex-col gap-1.5">
        <h2 className="sec-h">Potential use cases</h2>
        <p>
          Where AI could take on more of the work, biggest opportunity first.
        </p>
      </div>
      <div className="flex flex-col gap-4">
        <DeptTags depts={Object.keys(POTENTIAL)} dept={dept} onPick={setDept} />
        <div className={grid}>
          {POTENTIAL[dept].map((it) => (
            <UseCaseCard key={it.text} item={it} />
          ))}
        </div>
      </div>
      <CardFooter />
    </section>
  );
}
