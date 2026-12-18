// The People tab's list: everyone in the company as the same rows "Your AI
// champions" uses on the Summary, with the old table's filters (status,
// department, search). What the table's other columns held now lives in the
// person details modal.
import { useMemo, useState } from "react";
import searchIcon from "../../assets/icons/search.svg?raw";
import { Button } from "../../components/Button";
import { CardFooter, InlineIcon } from "../AssessmentPlan";
import { PEOPLE, type Person } from "./peopleData";
import { PersonModal } from "./PersonModal";
import { PersonRow } from "./PersonRow";

const STATUSES = [
  { id: "all", label: "Everyone" },
  { id: "complete", label: "Complete" },
  { id: "in_progress", label: "In progress" },
] as const;
type StatusId = (typeof STATUSES)[number]["id"];

const DEPTS = [...new Set(PEOPLE.map((p) => p.dept))].sort();
const field =
  "h-9 rounded-full border border-gray-stroke bg-white text-[14px] text-gray-dark outline-none focus:border-gray-dark";

export function PeopleList() {
  const [status, setStatus] = useState<StatusId>("all");
  const [dept, setDept] = useState("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Person | null>(null);

  const count = (id: StatusId) =>
    PEOPLE.filter((p) => id === "all" || p.status === id).length;
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PEOPLE.filter(
      (p) =>
        (status === "all" || p.status === status) &&
        (dept === "all" || p.dept === dept) &&
        (!q || `${p.name} ${p.email} ${p.dept}`.toLowerCase().includes(q)),
    );
  }, [status, dept, query]);

  return (
    // data-overview gives the card the Summary cards' styling.
    <div data-overview="">
      <section id="people-list" className="sec">
        <div className="flex flex-col gap-1.5">
          <h2 className="sec-h">People</h2>
          <p>
            Everyone invited to the assessment, highest overall score first.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Status"
          >
            {STATUSES.map((s) => (
              <Button
                key={s.id}
                size="sm"
                variant="outline"
                rounded="rounded-full"
                className="uc-tag"
                aria-pressed={s.id === status}
                onClick={() => setStatus(s.id)}
              >
                {s.label}
                <span className="font-normal text-gray-extra-light">
                  {count(s.id)}
                </span>
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Department"
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              className={`${field} cursor-pointer px-3`}
            >
              <option value="all">All departments</option>
              {DEPTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <label className="relative flex items-center">
              <span className="pointer-events-none absolute left-3 text-gray-extra-light">
                <InlineIcon svg={searchIcon} className="h-4 w-4" />
              </span>
              <input
                type="search"
                aria-label="Search people"
                placeholder="Search people"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={`${field} w-[220px] pl-9 pr-3`}
              />
            </label>
          </div>
        </div>
        {shown.length ? (
          <ul className="m-0 flex list-none flex-col border-t border-gray-stroke p-0 [&>li:last-child]:border-b-0">
            {shown.map((p) => (
              <PersonRow key={p.email} p={p} onDetails={setOpen} />
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center">No one matches those filters.</p>
        )}
        <CardFooter>
          <span className="text-[14px] leading-none text-gray-extra-light">
            Showing {shown.length} of {PEOPLE.length} people
          </span>
        </CardFooter>
      </section>
      {open && <PersonModal person={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
