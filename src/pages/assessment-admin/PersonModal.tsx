// "Person details": everything the People table used to show in its columns
// (status, dates, AI tools, what the score was based on), plus the actions that
// apply to one person. Opens from a row's Details button.
import { useEffect, type ReactNode } from "react";
import downloadIcon from "../../assets/icons/download.svg?raw";
import externalIcon from "../../assets/icons/link-external.svg?raw";
import mailIcon from "../../assets/icons/mail.svg?raw";
import xIcon from "../../assets/icons/x.svg?raw";
import { Button } from "../../components/Button";
import { InlineIcon, Meter } from "../AssessmentPlan";
import { Avatar } from "./Avatar";
import type { Person } from "./peopleData";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[132px_minmax(0,1fr)] gap-x-4 border-b border-gray-stroke py-3 last:border-b-0">
      <dt className="text-[14px] leading-[1.45] text-gray-light">{label}</dt>
      <dd className="m-0 text-[14px] leading-[1.45] text-gray-dark">
        {children}
      </dd>
    </div>
  );
}

export function PersonModal({
  person: p,
  onClose,
}: {
  person: Person;
  onClose: () => void;
}) {
  // Escape closes; the page behind doesn't scroll while the modal is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = before;
    };
  }, [onClose]);

  const done = p.status === "complete";
  const first = p.name.split(" ")[0];
  return (
    <div
      className="cm-overlay"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="pm-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`${p.name}: details`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={p.name} size={56} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2 className="truncate font-serif text-[26px] font-medium leading-[1.2] text-gray-dark">
                {p.name}
              </h2>
              <span className="truncate text-[14px] leading-[1.45] text-gray-light">
                {p.dept} · {p.email}
              </span>
            </div>
          </div>
          <Button
            size="sm"
            variant="ghost"
            iconOnly
            aria-label="Close"
            onClick={onClose}
          >
            <InlineIcon svg={xIcon} className="h-4 w-4" />
          </Button>
        </div>

        {/* Their overall result, or where they've got to. */}
        <div className="flex flex-col gap-3 rounded-2xl bg-gray-hover p-5">
          {done ? (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex items-baseline gap-1">
                  <span className="font-serif text-[36px] font-medium leading-none text-gray-dark">
                    {p.score!.toFixed(1)}
                  </span>
                  <span className="text-[14px] text-gray-extra-light">/ 5</span>
                </span>
                <span className="pm-strong text-[14px] leading-none text-gray-dark">
                  {p.stage}
                </span>
              </div>
              <Meter score={p.score!} />
            </>
          ) : (
            <>
              <span className="pm-strong text-[15px] leading-[1.35] text-gray-dark">
                Not finished yet
              </span>
              <span className="text-[14px] leading-[1.45] text-gray-light">
                {first} was last on “{p.step}” on {p.active}. Their score
                appears once they reach their summary.
              </span>
            </>
          )}
        </div>

        <dl className="m-0 flex flex-col">
          <Field label="Status">
            {done ? "Complete" : `In progress · ${p.step}`}
          </Field>
          {done ? (
            <>
              <Field label="Finished">{p.finished}</Field>
              <Field label="Time taken">{p.took}</Field>
            </>
          ) : (
            <Field label="Last active">{p.active}</Field>
          )}
          <Field label="Department">{p.dept}</Field>
          <Field label="AI tools">
            {p.tool}
            <span className="text-gray-light">{` · ${p.often}`}</span>
          </Field>
          <Field label="Scored from">
            {p.source ?? "Nothing yet. Their answers so far are saved."}
          </Field>
        </dl>

        <div className="flex flex-wrap items-center gap-2">
          {done ? (
            <Button
              size="md"
              variant="dark"
              rounded="rounded-full"
              className="rp-cta"
            >
              View their report
              <InlineIcon svg={externalIcon} className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              size="md"
              variant="dark"
              rounded="rounded-full"
              className="rp-cta"
            >
              Send a reminder
            </Button>
          )}
          <Button
            size="md"
            variant="outline"
            rounded="rounded-full"
            className="rp-cta"
          >
            <InlineIcon svg={mailIcon} className="h-4 w-4" />
            Email {first}
          </Button>
          {done && (
            <Button
              size="md"
              variant="outline"
              rounded="rounded-full"
              className="rp-cta"
            >
              <InlineIcon svg={downloadIcon} className="h-4 w-4" />
              Export results
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
