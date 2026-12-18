// The Campaigns pages, shown in a modal over whichever tab you are on. The
// list of campaigns opens first; picking one swaps in that campaign's page
// (its dates and emails) with a back arrow, all without leaving the modal.
// The markup is the same generated pages the Campaigns tab used to show.
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import arrowRightIcon from "../../assets/icons/arrow-right.svg";
import closeIcon from "../../assets/icons/x.svg";
import { Button } from "../../components/Button";
import MaskIcon from "../../components/MaskIcon";
import { prototypePath, runCampaignScripts } from "./behaviors";
import { ADMIN_PAGES } from "./pages";

const BASE = "/assessment-plan/admin";

type View =
  | { page: "campaigns" }
  | { page: "campaign"; variant: keyof typeof ADMIN_PAGES.campaign };

export function CampaignsModal({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<View>({ page: "campaigns" });
  const navigate = useNavigate();
  const panel = useRef<HTMLDivElement>(null);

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

  // A campaign's page has its own script (the email preview's sizing); start
  // it each time that page is shown, and scroll the panel back to the top.
  const variant = view.page === "campaign" ? view.variant : "default";
  useEffect(() => {
    panel.current?.scrollTo({ top: 0 });
    if (view.page === "campaign") runCampaignScripts();
  }, [view.page, variant]);

  // Links inside are the source app's own. Ones that point within Campaigns
  // change what the modal shows; anything else closes it and goes there.
  const onLink = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>(
      "a[data-href]",
    );
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();
    const to = prototypePath(a.dataset.href ?? "", view.page);
    if (!to) return;
    const url = new URL(to, window.location.origin);
    if (url.pathname === `${BASE}/campaigns`) {
      setView({ page: "campaigns" });
    } else if (url.pathname.startsWith(`${BASE}/campaigns/`)) {
      const asked = url.searchParams.get("preview") ?? "default";
      setView({
        page: "campaign",
        variant: (asked in ADMIN_PAGES.campaign
          ? asked
          : "default") as keyof typeof ADMIN_PAGES.campaign,
      });
    } else {
      onClose();
      if (url.pathname !== window.location.pathname) navigate(to);
    }
  };

  const Content =
    view.page === "campaign"
      ? ADMIN_PAGES.campaign[view.variant]
      : ADMIN_PAGES.campaigns.default;

  return (
    <div
      className="cm-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="cm-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Campaigns"
        ref={panel}
      >
        <div className="cm-bar">
          {view.page === "campaign" ? (
            <Button
              size="md"
              variant="secondary"
              iconOnly
              rounded="rounded-full"
              aria-label="Back to all campaigns"
              onClick={() => setView({ page: "campaigns" })}
            >
              <MaskIcon
                src={arrowRightIcon}
                className="h-[18px] w-[18px] rotate-180"
              />
            </Button>
          ) : (
            <span />
          )}
          <Button
            size="md"
            variant="secondary"
            iconOnly
            rounded="rounded-full"
            aria-label="Close"
            onClick={onClose}
          >
            <MaskIcon src={closeIcon} className="h-[18px] w-[18px]" />
          </Button>
        </div>
        <div
          className="cm-body"
          onClickCapture={onLink}
          key={`${view.page}:${variant}`}
        >
          <Content />
        </div>
      </div>
    </div>
  );
}
