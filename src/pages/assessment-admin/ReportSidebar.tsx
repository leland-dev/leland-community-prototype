// The report's table of contents: a sticky card beside the content, like the
// sidebar on the individual results page (/assessment-plan). It lists the
// sections it is given and marks the one in view. Below the md breakpoint it
// is hidden and the report's own pill nav (sections/PartsNav) takes over.
import { useEffect, useState } from "react";

export type SidebarItem = { id: string; label: string };

// How far below the top of the window a part's top can be and still count as reached (clears the sticky bar).
const REACHED = 160;

export function ReportSidebar({ items: PARTS }: { items: SidebarItem[] }) {
  const [active, setActive] = useState(PARTS[0].id);
  useEffect(() => {
    const update = () => {
      let current = PARTS[0].id;
      for (const p of PARTS) {
        const el = document.getElementById(p.id);
        if (el && el.getBoundingClientRect().top <= REACHED) current = p.id;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [PARTS]);
  return (
    <nav className="rp-side" aria-label="Parts of the report">
      {PARTS.map((p) => (
        <a
          key={p.id}
          href={`#${p.id}`}
          className="rp-row"
          aria-current={active === p.id ? "true" : undefined}
          onClick={(e) => {
            e.preventDefault();
            document
              .getElementById(p.id)
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        >
          {p.label}
        </a>
      ))}
    </nav>
  );
}
