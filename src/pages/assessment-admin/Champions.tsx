// "Your AI champions": the Summary tab's preview of the People tab. The people
// furthest along, as a stack of rows that fades out, with a button into the
// full list. The rows and the data are the People tab's own (./peopleData),
// highest score first; a row's Details button opens the person's details.
import { useState } from "react";
import { CardFooter, Meter, VariantMenu } from "../AssessmentPlan";
import { PEOPLE, type Person } from "./peopleData";
import { PersonModal } from "./PersonModal";
import { num, PersonRow, stageText } from "./PersonRow";
import { DetailsLink } from "./TabPreviews";

// The eight furthest along.
const CHAMPIONS = PEOPLE.slice(0, 8);

type CellProps = { score: number; stage: string };
// A · everything on one line: score, meter, stage.
function CellInline({ score, stage }: CellProps) {
  return (
    <span className="flex items-center gap-3">
      <span className={`w-[24px] ${num}`}>{score.toFixed(1)}</span>
      <span className="w-[110px] shrink-0">
        <Meter score={score} />
      </span>
      <span className={stageText}>{stage}</span>
    </span>
  );
}

// B · the stage leads as a label, then the meter, with the score at its end.
function CellStageFirst({ score, stage }: CellProps) {
  return (
    <span className="flex items-center gap-3">
      <span className={`w-[82px] ${stageText}`}>{stage}</span>
      <span className="w-[110px] shrink-0">
        <Meter score={score} />
      </span>
      <span className={num}>{score.toFixed(1)}</span>
    </span>
  );
}

// C · the stage moves to the person's byline, leaving just score and meter.
function CellByline({ score }: CellProps) {
  return (
    <span className="flex items-center gap-3">
      <span className={`w-[24px] ${num}`}>{score.toFixed(1)}</span>
      <span className="w-[140px] shrink-0">
        <Meter score={score} />
      </span>
    </span>
  );
}

// D · a small ring in place of the bar, with the score and stage beside it.
function CellRing({ score, stage }: CellProps) {
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <span className="flex items-center gap-2.5">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
        <circle
          cx="12"
          cy="12"
          r={r}
          fill="none"
          stroke="#e5e5e5"
          strokeWidth="3"
        />
        <circle
          cx="12"
          cy="12"
          r={r}
          fill="none"
          stroke="#80aced"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(score / 5) * c} ${c}`}
          transform="rotate(-90 12 12)"
        />
      </svg>
      <span className={stageText}>
        <span className="ch-num text-gray-dark">{score.toFixed(1)}</span>
        {` · ${stage}`}
      </span>
    </span>
  );
}

// E · the first version: score and stage on a line above the meter.
function CellStacked({ score, stage }: CellProps) {
  return (
    <span className="flex w-[150px] flex-col gap-2">
      <span className={stageText}>
        <span className="ch-num text-gray-dark">{score.toFixed(1)}</span>
        {` · ${stage}`}
      </span>
      <Meter score={score} />
    </span>
  );
}

// Temporary: the layouts for the score cell, picked from the three-dot menu.
const VARIANTS = [
  { id: "inline", label: "Score, meter, stage", Cell: CellInline },
  { id: "stagefirst", label: "Stage, meter, score", Cell: CellStageFirst },
  { id: "byline", label: "Stage under the name", Cell: CellByline },
  { id: "ring", label: "Ring", Cell: CellRing },
  { id: "stacked", label: "Stacked (previous)", Cell: CellStacked },
];

export function Champions() {
  const [variant, setVariant] = useState("inline");
  const [open, setOpen] = useState<Person | null>(null);
  const { Cell } = VARIANTS.find((v) => v.id === variant)!;
  return (
    <section id="champions" className="sec">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <h2 className="sec-h">Your AI champions</h2>
          <p>
            The people furthest along with AI: your best examples of what good
            looks like, and the ones to lead everyone else.
          </p>
        </div>
        <VariantMenu options={VARIANTS} value={variant} onChange={setVariant} />
      </div>
      <div className="relative">
        <ul className="m-0 flex list-none flex-col p-0">
          {CHAMPIONS.map((p) => (
            <PersonRow
              key={p.name}
              p={p}
              byline={variant === "byline" ? `${p.dept} · ${p.stage}` : p.dept}
              cell={<Cell score={p.score!} stage={p.stage!} />}
              onDetails={setOpen}
            />
          ))}
        </ul>
        {/* The list runs on in the People tab: fade its last rows out. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[140px] bg-gradient-to-b from-transparent to-white" />
      </div>
      <CardFooter>
        <DetailsLink to="people">View all people</DetailsLink>
      </CardFooter>
      {open && <PersonModal person={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
