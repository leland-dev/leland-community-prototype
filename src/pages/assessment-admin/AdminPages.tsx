// The admin app's other tabs (Departments, People, Campaigns and one
// campaign's page, Settings), recreated like the report: static markup
// generated from the app's own rendered pages (./pages), inside the shared
// shell. Where the app picks a sub-state from the URL's query (?dept=, ?step=,
// ?preview=), so does this, with the same names.
import { useSearchParams } from "react-router-dom";
import { AdminShell } from "./AdminShell";
import { ADMIN_PAGES } from "./pages";
import { Spread } from "./sections/Spread";
import { SpreadTeams } from "./sections/SpreadTeams";
import { Teams } from "./sections/Teams";

type Tab = keyof typeof ADMIN_PAGES;

// The query parameter that picks each tab's sub-state, where it has any.
const PARAM: Partial<Record<Tab, string>> = {
  departments: "dept",
  campaign: "preview",
  settings: "step",
};

export default function AdminPages({ tab }: { tab: Tab }) {
  const [params] = useSearchParams();
  const variants: Record<string, () => React.JSX.Element> = ADMIN_PAGES[tab];
  const param = PARAM[tab];
  const asked = (param && params.get(param)) || "default";
  const variant = asked in variants ? asked : "default";
  const Content = variants[variant];
  return (
    // The key remounts the shell for each page and sub-state, so its scripts
    // start again on the new markup, as they would after a page load.
    <AdminShell page={tab} key={`${tab}:${variant}`}>
      {/* The Summary report's cross-department cards, shown here ahead of the
          Departments page's own content. data-overview gives them the
          report's card styling. */}
      {tab === "departments" && (
        <div className="rp-dept-cards" data-overview="">
          <Teams />
          <Spread />
          <SpreadTeams />
        </div>
      )}
      <Content />
    </AdminShell>
  );
}
