// The two controls at the top right of every admin tab, in the pattern of the
// coach's membership page: a text button (Campaigns, which opens the campaigns
// modal) and a three-dot menu (Share assessment, Get help).
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import airplaneIcon from "../../assets/icons/airplane.svg?raw";
import dotsHorizontalIcon from "../../assets/icons/dots-horizontal.svg";
import helpIcon from "../../assets/icons/help.svg";
import linkIcon from "../../assets/icons/link.svg";
import { Button } from "../../components/Button";
import MaskIcon from "../../components/MaskIcon";
import { InlineIcon } from "../AssessmentPlan";
import { CampaignsModal } from "./CampaignsModal";

const ITEM =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-3 text-[14px] font-semibold text-gray-dark transition-colors hover:bg-gray-hover";

function ActionsMenu() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ right: 0, top: 0 });

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    setPos({ right: window.innerWidth - r.right, top: r.bottom + 6 });
  }, [open]);

  // The share dialog is the report's own; it sits in the page on every tab.
  const share = () => {
    setOpen(false);
    const dialog = document.querySelector<HTMLDialogElement>("[data-invite]");
    if (dialog && !dialog.open) dialog.showModal();
  };

  return (
    <div ref={triggerRef} className="inline-flex">
      <Button
        size="md"
        variant="secondary"
        iconOnly
        rounded="rounded-full"
        aria-label="More actions"
        onClick={() => setOpen((o) => !o)}
      >
        <MaskIcon src={dotsHorizontalIcon} className="h-[18px] w-[18px]" />
      </Button>
      {createPortal(
        <>
          {open && (
            <button
              aria-hidden
              tabIndex={-1}
              className="fixed inset-0 z-[100] cursor-default"
              onClick={() => setOpen(false)}
            />
          )}
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
                style={{
                  position: "fixed",
                  right: pos.right,
                  top: pos.top,
                  minWidth: 200,
                }}
                className="z-[101] rounded-2xl border border-gray-stroke bg-white p-2 shadow-lg"
              >
                <button type="button" onClick={share} className={ITEM}>
                  <MaskIcon src={linkIcon} className="h-[18px] w-[18px]" />
                  Share assessment
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className={ITEM}
                >
                  <MaskIcon src={helpIcon} className="h-[18px] w-[18px]" />
                  Get help
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </>,
        document.body,
      )}
    </div>
  );
}

export function HeaderActions() {
  const [campaigns, setCampaigns] = useState(false);
  return (
    <>
      <Button
        size="md"
        variant="secondary"
        rounded="rounded-full"
        className="rp-cta inline-flex items-center gap-1.5"
        onClick={() => setCampaigns(true)}
      >
        {/* Inline, not a mask: the stroke stays 1.5px at any size. */}
        <InlineIcon svg={airplaneIcon} className="h-[18px] w-[18px]" />
        Campaigns
      </Button>
      <ActionsMenu />
      {campaigns && <CampaignsModal onClose={() => setCampaigns(false)} />}
    </>
  );
}
