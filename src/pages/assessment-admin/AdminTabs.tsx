import { useNavigate } from "react-router-dom";
import { Pivot, type PivotTab } from "../../components/Pivot";
import type { AdminPage } from "./behaviors";

// "sentiment" and "plan" are the Summary report's other two parts, split out
// as tabs of their own (a trial: see SPLIT_PARTS in AssessmentAdminReport).
export type TabId =
  "overview" | "sentiment" | "plan" | "departments" | "people" | "campaigns";

const BASE = "/assessment-plan/admin";
const TABS: (PivotTab<TabId> & { to: string })[] = [
  { id: "overview", label: "Summary", to: BASE },
  { id: "sentiment", label: "Sentiment", to: `${BASE}/sentiment` },
  { id: "departments", label: "Departments", to: `${BASE}/departments` },
  { id: "people", label: "People", to: `${BASE}/people` },
  { id: "plan", label: "Your plan", to: `${BASE}/plan` },
];

// The admin's section tabs: the shared Pivot bar, as on the coach's membership
// page, in place of the tabs the source app keeps in its top bar. A single
// campaign counts as Campaigns; Settings (still in the top bar) lights none.
export function AdminTabs({
  page,
  tab,
  className = "",
}: {
  page: AdminPage;
  /** Which tab is lit, where the page alone doesn't say (the report's three). */
  tab?: TabId;
  className?: string;
}) {
  const navigate = useNavigate();
  const active = tab ?? ((page === "campaign" ? "campaigns" : page) as TabId);
  return (
    <Pivot
      className={className}
      fill={false}
      tabs={TABS}
      active={active}
      onChange={(id) => navigate(TABS.find((t) => t.id === id)!.to)}
    />
  );
}
