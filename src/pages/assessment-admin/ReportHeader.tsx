import verizonLogo from "../../assets/org-logos/verizon-square.jpg";
import { AdminTabs, type TabId } from "./AdminTabs";
import type { AdminPage } from "./behaviors";
import { HeaderActions } from "./HeaderActions";

// The top of every admin tab: the company's logo with completion, the
// Campaigns button and a three-dot menu across from it, the headline as on the individual results page, then
// the section tabs. It stays put as you move between Summary, Departments,
// People and Campaigns.
export function ReportHeader({ page, tab }: { page: AdminPage; tab?: TabId }) {
  return (
    <div className="rp-head">
      <header>
        <div className="rp-top">
          <img className="rp-logo" src={verizonLogo} alt="Verizon" />
          <div className="rp-actions">
            <div className="rp-done">
              {/* 32 of 44 is 73%: the ring's circumference is 100, so the
                  dash length is the percentage. */}
              <svg viewBox="0 0 36 36" role="img" aria-label="73% completed">
                <circle cx="18" cy="18" r="15.9155" stroke="#e5e5e5" />
                <circle
                  cx="18"
                  cy="18"
                  r="15.9155"
                  stroke="#80aced"
                  strokeDasharray="73 100"
                  strokeLinecap="round"
                  transform="rotate(-90 18 18)"
                />
              </svg>
              32 of 44 completed
            </div>
            <HeaderActions />
          </div>
        </div>
        <h1 className="rp-title">Verizon AI Inventory Report</h1>
        <p className="rp-sub">
          How your team uses AI today, and where it could do more.
        </p>
      </header>
      <AdminTabs page={page} tab={tab} />
    </div>
  );
}
