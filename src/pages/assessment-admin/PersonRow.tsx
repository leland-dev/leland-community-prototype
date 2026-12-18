// One person as a list row: avatar, name and department, their overall score
// on a small meter with their stage, and a Details button. Shared by "Your AI
// champions" on the Summary and the People tab's list.
import type { ReactNode } from "react";
import { Button } from "../../components/Button";
import { Meter } from "../AssessmentPlan";
import { Avatar } from "./Avatar";
import type { Person } from "./peopleData";

export const num = "ch-num text-[14px] leading-none text-gray-dark";
export const stageText = "text-[14px] leading-none text-gray-extra-light";

// Score, meter, stage on one line. People who haven't finished have no score.
export function ScoreCell({ p }: { p: Person }) {
  if (p.score === null)
    return <span className={stageText}>In progress · no score yet</span>;
  return (
    <span className="flex items-center gap-3">
      <span className={`w-[24px] ${num}`}>{p.score.toFixed(1)}</span>
      <span className="w-[110px] shrink-0">
        <Meter score={p.score} />
      </span>
      <span className={stageText}>{p.stage}</span>
    </span>
  );
}

export function PersonRow({
  p,
  byline = p.dept,
  cell = <ScoreCell p={p} />,
  onDetails,
}: {
  p: Person;
  byline?: ReactNode;
  cell?: ReactNode;
  onDetails: (p: Person) => void;
}) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-gray-stroke py-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
      <span className="flex min-w-0 items-center gap-3">
        <Avatar name={p.name} size={36} />
        <span className="flex min-w-0 flex-col">
          <span className="ch-strong truncate text-[15px] leading-[1.35] text-gray-dark">
            {p.name}
          </span>
          <span className="truncate text-[13px] leading-[1.45] text-gray-light">
            {byline}
          </span>
        </span>
      </span>
      <span className="hidden sm:block">{cell}</span>
      <span className="justify-self-end">
        <Button
          size="sm"
          variant="outline"
          rounded="rounded-full"
          className="rp-cta"
          onClick={() => onDetails(p)}
        >
          Details
        </Button>
      </span>
    </li>
  );
}
