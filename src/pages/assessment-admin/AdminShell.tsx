// The frame every page of the admin app shares: the white bar with its tabs,
// and the centred column under it. It also starts the page's behaviour
// (./behaviors.ts) once the markup is on screen, which is what makes the tabs
// and the links between pages work.
import { useEffect, useRef, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import "./admin.css";
import "./overrides.css";
import { initBehaviors, type AdminPage } from "./behaviors";
import type { TabId } from "./AdminTabs";
import { ReportHeader } from "./ReportHeader";
import { AdminHeader } from "./sections/AdminHeader";
import { InviteDialog } from "./sections/InviteDialog";

export function AdminShell({
  page,
  tab,
  children,
}: {
  page: AdminPage;
  /** The tab to light, where it isn't the page's own (the report's three). */
  tab?: TabId;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (root.current) initBehaviors(root.current, page, navigate);
    // Once per mount: a different page or sub-state mounts a fresh shell (see the key in AdminPages).
  }, []);
  // Settings is a wizard reached from the top bar, not one of the tabs: it
  // keeps the app's own narrower column and has no shared header.
  const tabbed = page !== "settings";
  // The header's Share button opens the invite dialog. Summary and People
  // carry their own copy of it; the other tabs get one here.
  const needsDialog =
    page === "departments" || page === "campaigns" || page === "campaign";
  return (
    <div className="asmt bg-white text-(--ink) antialiased">
      <div className="inv" ref={root}>
        <AdminHeader />
        <main
          className="mx-auto box-border w-full px-4 pb-24 pt-8 sm:px-6 sm:pt-12"
          style={{ maxWidth: tabbed ? 1240 : 1120 }}
        >
          {tabbed && <ReportHeader page={page} tab={tab} />}
          {children}
          {needsDialog && <InviteDialog />}
        </main>
      </div>
    </div>
  );
}
