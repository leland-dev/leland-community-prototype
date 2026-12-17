import { type ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import { categoryBuckets } from "./BrowseMenu";
import layoutGridIcon from "../assets/icons/layout-grid.svg";
import briefcaseIcon from "../assets/icons/briefcase.svg";
import codeIcon from "../assets/icons/code.svg";
import dotsHorizontalIcon from "../assets/icons/dots-horizontal.svg";

const strokeIcon = (path: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-gray-light" aria-hidden>
    {path}
  </svg>
);

const popularGlyph = strokeIcon(<path d="M12 2.5 13.6 8l5.9.5-4.5 3.8 1.4 5.7L12 15l-5.4 3-.1-.1 1.4-5.7-4.5-3.8L8.4 8 12 2.5Z" />);
const aiGlyph = strokeIcon(<><circle cx="12" cy="12" r="2.3" /><ellipse cx="12" cy="12" rx="9" ry="3.6" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" /></>);
const schoolGlyph = strokeIcon(<><path d="M2 8 12 3l10 5-10 5-10-5Z" /><path d="M6 10.5V16c0 1.1 2.7 2 6 2s6-.9 6-2v-5.5" /><path d="M21 8v6" /></>);
const testPrepGlyph = strokeIcon(<><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 3h6a1 1 0 0 1 1 1v1H8V4a1 1 0 0 1 1-1Z" /><path d="M8.5 11.5h7M8.5 15h4.5" /></>);
const financeGlyph = strokeIcon(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M12 9v6M9.8 10.3c0-.8.9-1.3 2.2-1.3s2.2.6 2.2 1.4c0 1.9-4.4 1-4.4 2.9 0 .8.9 1.4 2.2 1.4s2.2-.5 2.2-1.3" /></>);
const healthGlyph = strokeIcon(<><path d="M12 21s-7-4.35-9.5-8.5C.7 8.9 2.2 5 6 5c2 0 3.5 1.2 4.5 2.7C11.5 6.2 13 5 15 5c3.8 0 5.3 3.9 3.5 7.5C20 16.65 12 21 12 21Z" /><path d="M9.5 10.5h5M12 8v5" /></>);
const lawGlyph = strokeIcon(<><path d="m14 5 5 5" /><path d="m7 12 5-5 5 5-5 5Z" /><path d="M3 21h8" /><path d="M5 21v-5l3-3" /></>);
const artsGlyph = strokeIcon(<><path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3c1.8 0 3.2-1.4 3.2-3.2C20.5 6.6 16.7 3 12 3Z" /><circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none" /><circle cx="11" cy="7.5" r="1" fill="currentColor" stroke="none" /><circle cx="15.5" cy="8.5" r="1" fill="currentColor" stroke="none" /></>);
const productGlyph = strokeIcon(<><path d="M20.5 9.5V7a2 2 0 0 0-1-1.7l-6-3.5a2 2 0 0 0-2 0l-6 3.5A2 2 0 0 0 4.5 7v2.5" /><path d="M4.5 14.5V17a2 2 0 0 0 1 1.7l6 3.5a2 2 0 0 0 2 0l6-3.5a2 2 0 0 0 1-1.7v-2.5" /><circle cx="12" cy="12" r="3.2" /></>);

const maskIcon = (src: string) => (
  <span
    aria-hidden
    className="h-5 w-5 shrink-0 bg-current text-gray-light"
    style={{
      maskImage: `url("${src}")`,
      WebkitMaskImage: `url("${src}")`,
      maskSize: "contain",
      WebkitMaskSize: "contain",
      maskRepeat: "no-repeat",
      WebkitMaskRepeat: "no-repeat",
      maskPosition: "center",
      WebkitMaskPosition: "center",
    }}
  />
);

const chevronRight = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 text-gray-light" aria-hidden>
    <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const bucketIcons: Record<string, ReactNode> = {
  Popular: popularGlyph,
  General: maskIcon(layoutGridIcon),
  AI: aiGlyph,
  "School Admissions": schoolGlyph,
  "Test Prep": testPrepGlyph,
  Business: maskIcon(briefcaseIcon),
  "Finance & Accounting": financeGlyph,
  Product: productGlyph,
  Technology: maskIcon(codeIcon),
  "Health & Medicine": healthGlyph,
  "Law & Public Service": lawGlyph,
  "Arts, Media, and Entertainment": artsGlyph,
};

const rowCls =
  "flex w-full items-center gap-3 rounded-lg px-3 py-[9px] text-left text-[14px] font-medium text-gray-dark transition-colors hover:bg-[#222222]/5";

export function SearchCategoriesMenu({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
          className="absolute left-0 top-full z-50 mt-2 w-[360px] overflow-hidden rounded-2xl border border-gray-stroke bg-white p-2 shadow-lg"
        >
          {categoryBuckets.map((name) => (
            <button key={name} type="button" onClick={onNavigate} className={rowCls}>
              {bucketIcons[name]}
              <span className="flex-1">{name}</span>
              {chevronRight}
            </button>
          ))}
          <button type="button" onClick={onNavigate} className={rowCls}>
            {maskIcon(dotsHorizontalIcon)}
            <span className="flex-1">More</span>
            {chevronRight}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
