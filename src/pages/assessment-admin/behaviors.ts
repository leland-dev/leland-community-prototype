// The report's own scripts, copied from the landing-pages app (AdminShell,
// the summary page and its components) with one change: each runs inside a
// function here instead of on page load. They work on the rendered DOM by
// data attribute, exactly as on the original page.
import { mountOrb } from "./orb";
import { brandVars, logoShape, parseColor, toHex } from "./lib/brand";
import { readSetupMessage } from "./lib/leland-frame";

/** The tabs of the admin app. "campaign" is one campaign's own page, under Campaigns. */
export type AdminPage =
  "overview" | "departments" | "people" | "campaigns" | "campaign" | "settings";

const BASE = "/assessment-plan/admin";

/** Where a link from the admin app leads in this prototype, or null when it has nowhere to go here. */
export function prototypePath(href: string, page: AdminPage): string | null {
  let url: URL;
  try {
    url = new URL(href, location.origin);
  } catch {
    return null;
  }
  if (url.origin !== location.origin) return null;
  // A person's own report. On the report and People pages the table opens it in a side panel instead.
  if (/^\/ai-inventory\/admin\/runs\/[^/]+$/.test(url.pathname))
    return page === "campaign" ? "/assessment-plan" : null;
  const m = url.pathname.match(/^\/ai-inventory\/admin\/c\/[^/]+(?:\/(.*))?$/);
  if (!m) return null;
  const rest = m[1] ?? "";
  if (rest === "") return url.search ? null : BASE; // the report's own server-side filters have no copy here
  if (rest === "departments") return `${BASE}/departments${url.search}`;
  if (rest === "runs") return `${BASE}/people${url.search}`;
  if (rest === "campaigns") return `${BASE}/campaigns`;
  if (/^campaigns\/[^/]+$/.test(rest))
    return `${BASE}/campaigns/fall-2026${url.search}`;
  if (rest === "setup") return `${BASE}/settings${url.search}`;
  return null;
}

// The pages here have no server behind them: anything that would save or read
// from the admin app's API gets a plain failure, which each caller already handles.
const offlineFetch: typeof fetch = async () =>
  new Response(JSON.stringify({ error: "Not available in the prototype." }), {
    status: 503,
    headers: { "content-type": "application/json" },
  });

// ── The shell: the bar, the account menu, the orb, the staff menu ──
function shellScript() {
  // Michael's orb (the taker side's dot cube, orb.ts, used as is): any <canvas data-orb> in an admin page; data-orb-size sets
  // the size (24–64), data-orb-state the pose. At rest it breathes; reduced motion holds it still (orb.ts reads the setting).
  for (const cv of document.querySelectorAll<HTMLCanvasElement>(
    "canvas[data-orb]",
  )) {
    mountOrb(cv, {
      display: Number(cv.dataset.orbSize) || 44,
      state:
        (cv.dataset.orbState as "breathing" | "working" | undefined) ??
        "breathing",
      ink: cv.dataset.orbInk || undefined,
    });
  }
  // The chart tooltip (Nov 23; the dataviz rule: a per-mark tooltip on every bar, segment and arc, the same on keyboard focus):
  // any element with data-tt shows one floating bubble, the value first and strong (data-tt-v), the label under it (data-tt).
  // Text goes in with textContent; the mark lifts (.tt-on) while it is read. CSS-only .hint tips stay as they were.
  {
    const tt = document.createElement("div");
    tt.className = "tt";
    tt.setAttribute("role", "tooltip");
    tt.hidden = true;
    const v = document.createElement("b");
    const l = document.createElement("span");
    tt.append(v, l);
    (document.querySelector(".inv") ?? document.body).appendChild(tt);
    let cur: HTMLElement | null = null;
    let viaFocus = false;
    const place = (x: number, y: number) => {
      const w = tt.offsetWidth;
      const h = tt.offsetHeight;
      const left = Math.min(
        window.innerWidth - w - 12,
        Math.max(12, x - w / 2),
      );
      const top = y - h - 14 < 8 ? y + 22 : y - h - 14;
      tt.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    };
    const show = (el: HTMLElement, x?: number, y?: number) => {
      if (cur && cur !== el) cur.classList.remove("tt-on");
      cur = el;
      el.classList.add("tt-on");
      v.textContent = el.dataset.ttV ?? "";
      v.hidden = !el.dataset.ttV;
      l.textContent = el.dataset.tt ?? "";
      tt.hidden = false;
      const r = el.getBoundingClientRect();
      place(x ?? r.left + r.width / 2, y ?? r.top);
    };
    const hide = () => {
      cur?.classList.remove("tt-on");
      cur = null;
      tt.hidden = true;
    };
    document.addEventListener("pointermove", (e) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>(
        "[data-tt]",
      );
      if (el) {
        viaFocus = false;
        show(el, e.clientX, e.clientY);
      } else if (cur && !viaFocus) hide();
    });
    document.addEventListener("focusin", (e) => {
      // Round 4: a focusable row that holds a mark (a band or frequency row's button) shows that mark's bubble.
      const t = e.target as Element | null;
      const el =
        t?.closest?.<HTMLElement>("[data-tt]") ??
        (t?.matches?.("[data-chart-mark]")
          ? t.querySelector<HTMLElement>("[data-tt]")
          : null);
      if (!el) return;
      viaFocus = true;
      show(el);
    });
    document.addEventListener("focusout", hide);
    // A scroll moves a keyboard-focused mark's bubble with it (focusing can scroll the page); a pointer's bubble just goes.
    window.addEventListener(
      "scroll",
      () => {
        if (cur && viaFocus) show(cur);
        else if (cur) hide();
      },
      { passive: true },
    );
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") hide();
    });
  }
  // A heading's name is its words, not its tip (round 4): an info glyph inside a heading is role=img with the whole explanation as
  // its label, which a screen reader would read as part of the heading. The heading gets its own words as its name; the glyph keeps
  // its label for when it is focused.
  for (const h of document.querySelectorAll<HTMLElement>(
    ".inv h1, .inv h2, .inv h3",
  )) {
    if (!h.querySelector(".info") || h.hasAttribute("aria-label")) continue;
    const c = h.cloneNode(true) as HTMLElement;
    c.querySelectorAll(".info, .tip, .sr-only, [data-title-count]").forEach(
      (x) => x.remove(),
    ); // a live count stays out of a fixed name
    const words = (c.textContent ?? "").replace(/\s+/g, " ").trim();
    if (words) h.setAttribute("aria-label", words);
  }
  // Ticks land on whole pixels (Nov 24): the pitch is the largest whole number of pixels that fits forty ticks in the row.
  const fitTicks = () => {
    for (const el of document.querySelectorAll<HTMLElement>(
      "[data-ticks-fit]",
    )) {
      const w = el.clientWidth;
      if (w > 0)
        el.style.setProperty(
          "--pitch",
          `${Math.max(3, Math.min(8, Math.floor((w - 2) / 39)))}px`,
        );
      // and the row starts on a whole pixel even when its card sits on a fraction of one
      const left = el.getBoundingClientRect().left;
      el.style.setProperty(
        "--tk-shift",
        `${(Math.round(left) - left).toFixed(3)}px`,
      );
    }
  };
  fitTicks();
  window.addEventListener("resize", fitTicks);
  // One tab stop per chart (Nov 24; the dataviz rule): inside a [data-chart], Tab lands on one mark and the arrow keys move between
  // them (a roving tabindex); Home and End jump to the ends. Every mark still shows its tooltip on focus.
  for (const chart of document.querySelectorAll<HTMLElement>("[data-chart]")) {
    // The marks are read again whenever the chart changes (PR review): marks revealed later (Show all, another department's group) join the
    // roving set, hidden ones leave it, and a lone mark still gets its tab stop.
    const getMarks = () =>
      [
        ...chart.querySelectorAll<HTMLElement>(
          "[data-tt], .hint[tabindex], [data-chart-mark]",
        ),
      ].filter(
        (m) =>
          !m.closest("[hidden]") &&
          !m.parentElement?.closest("[data-chart-mark]"),
      ); // a mark inside a focusable row is reached
    const refresh = () => {
      const marks = getMarks();
      const current =
        marks.find((m) => m.getAttribute("tabindex") === "0") ?? marks[0];
      marks.forEach((m) =>
        m.setAttribute("tabindex", m === current ? "0" : "-1"),
      );
    };
    refresh();
    new MutationObserver(refresh).observe(chart, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["hidden"],
    });
    chart.addEventListener("keydown", (e) => {
      const marks = getMarks();
      const i = marks.indexOf(document.activeElement as HTMLElement);
      if (i < 0) return;
      const next =
        e.key === "ArrowRight" || e.key === "ArrowDown"
          ? i + 1
          : e.key === "ArrowLeft" || e.key === "ArrowUp"
            ? i - 1
            : e.key === "Home"
              ? 0
              : e.key === "End"
                ? marks.length - 1
                : null;
      if (next === null) return;
      e.preventDefault();
      const to = marks[Math.max(0, Math.min(marks.length - 1, next))]!;
      marks[i]!.setAttribute("tabindex", "-1");
      to.setAttribute("tabindex", "0");
      to.focus();
    });
  }
  // The current tab (and the wizard's current step) scrolls into view on a phone, where they are a strip of their own; only the strip moves, never the page.
  for (const el of document.querySelectorAll<HTMLElement>(
    '.adm-tabs [aria-current="page"], .setup-steps [aria-current="step"]',
  )) {
    const strip = el.parentElement;
    if (strip && strip.scrollWidth > strip.clientWidth)
      strip.scrollLeft =
        el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2;
  }
  // Tooltips (Tip.astro's glyph and the pages' .hint wrappers): keep the bubble inside the viewport. Past the right edge it hangs
  // from the right; past the left edge from the left; past the bottom it flips above (Chandler, Oct 30: tooltips on every number).
  // Measured from the host's box and the bubble's size, not the bubble's current position: the bubble animates in, so its own rect
  // mid-transition would lie about where it ends up.
  const keepOnScreen = (host: HTMLElement) => {
    const tip = host.querySelector<HTMLElement>(".tip");
    if (!tip) return;
    host.classList.remove("tip-end", "tip-start", "tip-flip");
    const h = host.getBoundingClientRect();
    const w = tip.offsetWidth;
    const left = host.classList.contains("hint")
      ? h.left + h.width / 2 - w / 2
      : h.left;
    if (left + w > window.innerWidth - 12) host.classList.add("tip-end");
    else if (left < 12) host.classList.add("tip-start");
    if (
      !host.classList.contains("tip-up") &&
      h.bottom + 8 + tip.offsetHeight > window.innerHeight - 12
    )
      host.classList.add("tip-flip");
  };
  for (const host of document.querySelectorAll<HTMLElement>(".info, .hint")) {
    host.addEventListener("mouseenter", () => keepOnScreen(host));
    host.addEventListener("focus", () => keepOnScreen(host));
  }
  // "Copy the link" buttons: data-copy holds the text; the label says Copied for a moment.
  for (const btn of document.querySelectorAll<HTMLElement>("[data-copy]")) {
    if (!btn.title) btn.title = "Copy the link";
    btn.addEventListener("click", async () => {
      const label = btn.querySelector<HTMLElement>("[data-copy-label]");
      const was = label?.textContent ?? "";
      try {
        await navigator.clipboard.writeText(btn.dataset.copy ?? "");
        if (label) label.textContent = "Copied";
      } catch {
        if (label) label.textContent = "Select and copy the link";
      }
      window.setTimeout(() => {
        if (label) label.textContent = was;
      }, 1800);
    });
  }
}

// ── The summary page: chapter tabs, breakdown panels, charts ──
function indexScript() {
  // What blocks people most (Dec 8): a slice and its label light together, from either one; leaving restores all.
  {
    const wrap = document.querySelector<HTMLElement>("[data-ob]");
    const slices = [
      ...(wrap?.querySelectorAll<SVGElement>("[data-ob-slice]") ?? []),
    ];
    const rows = [
      ...(wrap?.querySelectorAll<HTMLElement | SVGElement>("[data-ob-row]") ??
        []),
    ];
    const sync = (i: string | null) => {
      if (!wrap) return;
      wrap.classList.toggle("is-picking", i !== null);
      for (const s of slices)
        s.classList.toggle("is-on", s.dataset.obSlice === i);
      for (const r of rows) r.classList.toggle("is-on", r.dataset.obRow === i);
    };
    const bind = (el: HTMLElement | SVGElement, i: string | undefined) => {
      el.addEventListener("mouseenter", () => sync(i ?? null));
      el.addEventListener("mouseleave", () => sync(null));
      el.addEventListener("focus", () => sync(i ?? null));
      el.addEventListener("blur", () => sync(null));
    };
    for (const r of rows) bind(r, r.dataset.obRow);
    for (const s of slices) bind(s, s.dataset.obSlice);
  }

  // Tap a score to see what made it (Nov 24): a card opens its spread; the same card, Close or Escape shuts it.
  // Round 3 (nothing shifts after you act): the spread opens in place, right under the clicked card's row, not below the whole
  // grid; it is a full-width item of the cards' own grid, moved after the last card on that row (on a phone, the card itself).
  {
    const panel = document.querySelector<HTMLElement>("[data-nine-spread]");
    const cards = [
      ...document.querySelectorAll<HTMLButtonElement>("[data-spread-open]"),
    ];
    const grid = document.querySelector<HTMLElement>(
      "[data-nine-grid] > .grid",
    );
    if (panel && grid) grid.append(panel);
    const place = (key: string) => {
      if (!panel || !grid) return;
      const all = [...grid.querySelectorAll<HTMLElement>("[data-nine-card]")];
      const card = all.find((c) => c.dataset.nineCard === key);
      if (!card) return;
      const top = card.offsetTop;
      const last =
        all.filter((c) => Math.abs(c.offsetTop - top) < 2).pop() ?? card;
      if (last.nextElementSibling !== panel) last.after(panel);
    };
    const show = (key: string | null) => {
      if (!panel) return;
      if (key) {
        panel.hidden = true;
        place(key);
      }
      for (const c of cards)
        c.setAttribute("aria-expanded", String(c.dataset.spreadOpen === key));
      for (const card of document.querySelectorAll<HTMLElement>(
        "[data-spread-card]",
      ))
        card.classList.toggle("is-open", card.dataset.spreadCard === key);
      for (const s of panel.querySelectorAll<HTMLElement>("[data-spread]"))
        s.hidden = s.dataset.spread !== key;
      panel.hidden = !key;
      if (key) panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
    for (const card of document.querySelectorAll<HTMLElement>(
      "[data-spread-card]",
    )) {
      card.addEventListener("click", (e) => {
        if ((e.target as HTMLElement).closest(".tip")) return;
        const btn = card.querySelector<HTMLButtonElement>("[data-spread-open]");
        show(
          btn?.getAttribute("aria-expanded") === "true"
            ? null
            : (card.dataset.spreadCard ?? null),
        );
      });
    }
    panel?.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).closest("[data-spread-close]")) {
        const open = cards.find(
          (c) => c.getAttribute("aria-expanded") === "true",
        );
        show(null);
        open?.focus();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && panel && !panel.hidden) show(null);
    });
    addEventListener("resize", () => {
      const open = cards.find(
        (c) => c.getAttribute("aria-expanded") === "true",
      );
      if (open?.dataset.spreadOpen) place(open.dataset.spreadOpen);
    });
  }
  // Long lists (Nov 24): the top five, then Show all; the rest were rendered, hidden, so nothing is lost.
  for (const btn of document.querySelectorAll<HTMLButtonElement>(
    "[data-more-btn]",
  )) {
    const list = btn.previousElementSibling as HTMLElement | null;
    btn.addEventListener("click", () => {
      const items = [
        ...(list?.querySelectorAll<HTMLElement>("[data-more-item]") ?? []),
      ];
      const open = btn.getAttribute("aria-expanded") === "true";
      for (const it of items) it.hidden = open;
      btn.setAttribute("aria-expanded", String(!open));
      btn.textContent = open
        ? (btn.dataset.moreLabel ?? "Show all")
        : "Show fewer";
    });
  }
  // The heat table's edge fade goes once it's scrolled to its end.
  for (const sc of document.querySelectorAll<HTMLElement>(
    "[data-tbl-scroll]",
  )) {
    const mark = () =>
      sc.classList.toggle(
        "at-end",
        sc.scrollLeft + sc.clientWidth >= sc.scrollWidth - 2,
      );
    sc.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    mark();
  }

  // Area by area: one department's charts at a time, and each department's "+N more areas" fold (Dec 7).
  {
    const sel = document.querySelector<HTMLSelectElement>("[data-area-dept]");
    sel?.addEventListener("change", () => {
      for (const g of document.querySelectorAll<HTMLElement>(
        "[data-area-group]",
      ))
        g.hidden = g.dataset.areaGroup !== sel.value;
    });
    for (const btn of document.querySelectorAll<HTMLButtonElement>(
      "[data-area-more]",
    )) {
      btn.addEventListener("click", () => {
        const open = btn.dataset.open !== "1";
        btn.dataset.open = open ? "1" : "";
        for (const el of btn
          .closest("[data-area-group]")
          ?.querySelectorAll<HTMLElement>("[data-area-extra]") ?? [])
          el.hidden = !open;
        btn.textContent = open
          ? "Show fewer areas"
          : (btn.dataset.moreWord ?? "");
      });
    }
  }

  // Try first: one department's people at a time (Dec 7).
  {
    const sel = document.querySelector<HTMLSelectElement>("[data-uc-dept]");
    sel?.addEventListener("change", () => {
      for (const g of document.querySelectorAll<HTMLElement>("[data-uc-group]"))
        g.hidden = g.dataset.ucGroup !== sel.value;
    });
  }

  // Back to top (Dec 7): the quiet link at the foot of the report.
  document
    .querySelector<HTMLAnchorElement>("[data-back-top]")
    ?.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

  // The marks grow in once: bars from zero, the needle from the left end (the shell's reduced-motion rule makes both instant).
  const grows = [...document.querySelectorAll<HTMLElement>("[data-grow]")];
  const needle = document.querySelector<HTMLElement>("[data-needle]");
  for (const g of grows) g.classList.add("pre");
  needle?.style.setProperty("--deg", "0deg");
  requestAnimationFrame(() => {
    void document.body.offsetWidth;
    requestAnimationFrame(() => {
      for (const g of grows) g.classList.remove("pre");
      needle?.style.setProperty("--deg", `${needle.dataset.deg ?? 0}deg`);
    });
  });

  // The band columns filter the people table (and light the band's column in the team table); a second click, or the chip's ×, clears it.
  // The invite modal is ShareModal.astro (its own script handles opening and the copy buttons).
  // The dev FAB (Nov 5): the menu opens on the flask and closes on a click outside or Escape.
  const fabBtn =
    document.querySelector<HTMLButtonElement>("[data-dev-fab-btn]");
  const fabMenu = document.querySelector<HTMLElement>("[data-dev-menu]");
  if (fabBtn && fabMenu) {
    const setOpen = (open: boolean) => {
      fabMenu.hidden = !open;
      fabBtn.setAttribute("aria-expanded", String(open));
    };
    fabBtn.addEventListener("click", () => setOpen(fabMenu.hidden));
    document.addEventListener("click", (e) => {
      if (!(e.target as HTMLElement).closest("[data-dev-fab]")) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
  }
  // The outline rail (Nov 5): the chapter nearest the top of the viewport is the current one.
  const tocLinks = [
    ...document.querySelectorAll<HTMLAnchorElement>("[data-toc-link]"),
  ];
  if (tocLinks.length) {
    const targets = tocLinks
      .map((a) => document.getElementById(a.dataset.tocLink!))
      .filter((x): x is HTMLElement => !!x);
    const mark = () => {
      const y = window.scrollY + 140;
      let cur: HTMLElement | null = null;
      for (const t of targets) if (t.offsetTop <= y) cur = t;
      if (!cur && targets[0])
        cur =
          window.scrollY + window.innerHeight >= document.body.scrollHeight - 2
            ? targets[targets.length - 1]!
            : null;
      for (const a of tocLinks)
        a.setAttribute(
          "aria-current",
          String(!!cur && a.dataset.tocLink === cur.id),
        );
    };
    window.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    mark();
  }
  const people = document.getElementById("people");
  const send = (detail: Record<string, string>) =>
    people?.dispatchEvent(new CustomEvent("people:filter", { detail }));
  const bandBtns = [
    ...document.querySelectorAll<HTMLButtonElement>("[data-band-btn]"),
  ];
  const bandCols = [
    ...document.querySelectorAll<HTMLElement>("[data-band-col]"),
  ];
  let activeBand = "";
  const paintBand = () => {
    for (const b of bandBtns)
      b.setAttribute(
        "aria-pressed",
        String(!!activeBand && b.dataset.bandBtn === activeBand),
      );
    for (const c of bandCols)
      c.classList.toggle(
        "is-hi",
        !!activeBand && c.dataset.bandCol === activeBand,
      );
  };
  for (const b of bandBtns)
    b.addEventListener("click", () => {
      const key = b.dataset.bandBtn ?? "";
      activeBand = activeBand === key ? "" : key;
      paintBand();
      send({
        band: activeBand,
        label: activeBand ? `${b.dataset.bandName ?? ""} only` : "",
      });
      if (activeBand)
        people?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  people?.addEventListener("people:cleared", () => {
    activeBand = "";
    paintBand();
    for (const t of document.querySelectorAll<HTMLElement>(
      "[data-team-row][aria-selected]",
    ))
      t.removeAttribute("aria-selected"); // the team row picked here goes with the filters (PR review)
  });

  // A department row picks that department in the people table.
  const teamRows = [
    ...document.querySelectorAll<HTMLElement>("[data-team-row]"),
  ];
  const pickDept = (row: HTMLElement) => {
    const dept = row.dataset.dept ?? "";
    if (!dept) return;
    const on = row.getAttribute("aria-selected") === "true";
    for (const t of teamRows) t.removeAttribute("aria-selected");
    if (!on) row.setAttribute("aria-selected", "true");
    send({ dept: on ? "all" : dept });
    if (!on) people?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  for (const row of teamRows) {
    if (!row.dataset.dept) continue;
    row.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).closest(".info")) return; // the explainer glyph only; a heat cell is part of the row
      pickDept(row);
    });
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pickDept(row);
      }
    });
  }

  // The team table sorts on any heading; the All departments row stays last.
  const team = document.querySelector<HTMLTableElement>("[data-team]");
  if (team) {
    const tbody = team.tBodies[0]!;
    const total = team.querySelector<HTMLElement>("[data-team-total]");
    const sorters = [
      ...team.querySelectorAll<HTMLButtonElement>("[data-sort-team]"),
    ];
    let key = "daily";
    let dir = -1;
    let picked = false; // until someone picks a heading, small groups (under five) and empty departments stay after the rest (Nov 24)
    const apply = () => {
      const rows = [...tbody.querySelectorAll<HTMLElement>("[data-team-row]")];
      const v = (r: HTMLElement) =>
        r.dataset[`v${key[0]!.toUpperCase()}${key.slice(1)}`] ?? "";
      rows.sort((a, b) => {
        if (!picked && a.dataset.vSmall !== b.dataset.vSmall)
          return Number(a.dataset.vSmall) - Number(b.dataset.vSmall);
        const x = v(a);
        const y = v(b);
        const nx = Number(x);
        const ny = Number(y);
        const c =
          x !== "" && y !== "" && !Number.isNaN(nx) && !Number.isNaN(ny)
            ? nx - ny
            : x.localeCompare(y);
        return c * dir;
      });
      for (const r of rows) tbody.appendChild(r);
      if (total) tbody.appendChild(total);
      for (const s of sorters) {
        const on = s.dataset.sortTeam === key;
        const arrow = s.querySelector<HTMLElement>("[data-arrow]");
        if (arrow) {
          arrow.textContent = on ? (dir > 0 ? "↑" : "↓") : "↕";
          arrow.style.color = on ? "#0f0f10" : "#c9cacd";
        }
        s.setAttribute("aria-pressed", String(on));
        s.closest("th")?.setAttribute(
          "aria-sort",
          on ? (dir > 0 ? "ascending" : "descending") : "none",
        );
      }
    };
    for (const s of sorters)
      s.addEventListener("click", () => {
        const k = s.dataset.sortTeam ?? "daily";
        dir = k === key ? -dir : k === "name" || k === "opp" ? 1 : -1;
        key = k;
        picked = true;
        apply();
      });
    apply();
  }
}

// ── Score spread: highlight one team ──
function spreadScript() {
  for (const root of document.querySelectorAll<HTMLElement>(
    "[data-score-spread]",
  )) {
    const chips = [
      ...root.querySelectorAll<HTMLButtonElement>("[data-sp-team]"),
    ];
    for (const c of chips) {
      c.addEventListener("click", () => {
        const team = c.dataset.spTeam ?? "";
        for (const x of chips) x.setAttribute("aria-pressed", String(x === c));
        for (const svg of root.querySelectorAll<SVGElement>("[data-sp-svg]"))
          svg.classList.toggle("is-hl", !!team);
        for (const d of root.querySelectorAll<SVGElement>("[data-sp-dot]"))
          d.classList.toggle("is-on", !!team && d.dataset.spDot === team);
        // The stage counts follow the team.
        const counts = JSON.parse(c.dataset.spCounts ?? "[]") as number[];
        const total = counts.reduce((a, b) => a + b, 0);
        for (const el of root.querySelectorAll<HTMLElement>("[data-sp-n]")) {
          const k = counts[Number(el.dataset.spN)] ?? 0;
          el.textContent = `${k} ${k === 1 ? "person" : "people"}`;
        }
        for (const el of root.querySelectorAll<HTMLElement>("[data-sp-p]"))
          el.textContent = `${total ? Math.round(((counts[Number(el.dataset.spP)] ?? 0) / total) * 100) : 0}%`;
      });
    }
  }
}

// ── Usage card: switch views ──
function usageScript() {
  for (const card of document.querySelectorAll<HTMLElement>("[data-usage]")) {
    const buttons = [
      ...card.querySelectorAll<HTMLButtonElement>("[data-us-view]"),
    ];
    for (const b of buttons) {
      b.addEventListener("click", () => {
        for (const x of buttons)
          x.setAttribute("aria-pressed", String(x === b));
        for (const p of card.querySelectorAll<HTMLElement>("[data-us-pane]"))
          p.hidden = p.dataset.usPane !== b.dataset.usView;
      });
    }
  }
}

// ── Sentiment statements: switch views ──
function sentimentScript() {
  for (const card of document.querySelectorAll<HTMLElement>(
    "[data-sx-statements]",
  )) {
    const buttons = [
      ...card.querySelectorAll<HTMLButtonElement>("[data-sx-view]"),
    ];
    for (const b of buttons) {
      b.addEventListener("click", () => {
        for (const x of buttons)
          x.setAttribute("aria-pressed", String(x === b));
        for (const p of card.querySelectorAll<HTMLElement>("[data-sx-pane]"))
          p.hidden = p.dataset.sxPane !== b.dataset.sxView;
      });
    }
  }
}

// ── The people table: search, filter, sort, pages, the report panel ──
function peopleScript() {
  for (const root of document.querySelectorAll<HTMLElement>("[data-people]")) {
    const rows = [...root.querySelectorAll<HTMLElement>("[data-row]")];
    const body = root.querySelector<HTMLElement>("[data-rows]")!;
    const chips = [
      ...root.querySelectorAll<HTMLButtonElement>("[data-filter]"),
    ];
    const search = root.querySelector<HTMLInputElement>("[data-search]");
    const dept = root.querySelector<HTMLSelectElement>("[data-dept]");
    const empty = root.querySelector<HTMLElement>("[data-empty]")!;
    const showing = root.querySelector<HTMLElement>("[data-showing]")!;
    const sorts = [...root.querySelectorAll<HTMLButtonElement>("[data-sort]")];
    const active = root.querySelector<HTMLElement>("[data-active]");
    const activeLabel = root.querySelector<HTMLElement>("[data-active-label]");
    let filter = root.dataset.initialFilter || "all";
    let sortKey = root.dataset.defaultSort || "activity";
    let dir = -1;
    // Pages (Nov 5): the matching rows, sorted, then only the page's slice shown.
    const pageSize = root.querySelector<HTMLSelectElement>("[data-page-size]");
    const pager = root.querySelector<HTMLElement>("[data-pager]");
    const pageAt = root.querySelector<HTMLElement>("[data-page-at]");
    let page = 1;
    // A filter set from outside the table (the overview's band columns): a band key and the words for the chip.
    let band = "";
    let bandLabel = "";
    const val = (r: HTMLElement) =>
      r.dataset[`sort${sortKey[0]!.toUpperCase()}${sortKey.slice(1)}`] ?? "";
    const apply = () => {
      const q = (search?.value ?? "").trim().toLowerCase();
      const d = dept?.value ?? "all";
      let n = 0;
      const match = new Set<HTMLElement>();
      for (const r of rows) {
        const ok =
          (filter === "all" || r.dataset.status === filter) &&
          (d === "all" || r.dataset.dept === d) &&
          (!band || r.dataset.band === band) &&
          (!q || (r.dataset.name ?? "").includes(q));
        if (ok) {
          n++;
          match.add(r);
        }
      }
      empty.hidden = n > 0;
      const emptyText = empty.querySelector<HTMLElement>("[data-empty-text]");
      if (rows.length && emptyText)
        emptyText.textContent = "No one matches these filters.";
      // The title's count follows the status chip (everyone, or only the finished), never the search or the department.
      const titleCount = root.querySelector<HTMLElement>("[data-title-count]");
      if (titleCount)
        titleCount.textContent = String(
          filter === "all"
            ? rows.length
            : rows.filter((r) => r.dataset.status === filter).length,
        );
      const sorted = [...rows].sort((a, b) => {
        const x = val(a);
        const y = val(b);
        const nx = Number(x);
        const ny = Number(y);
        const c =
          x !== "" && y !== "" && !Number.isNaN(nx) && !Number.isNaN(ny)
            ? nx - ny
            : x.localeCompare(y);
        return c * dir;
      });
      for (const r of sorted) body.appendChild(r);
      // The page's slice of the matches, in sorted order.
      const size = Number(pageSize?.value ?? 25) || 25;
      const pages = Math.max(1, Math.ceil(n / size));
      if (page > pages) page = pages;
      const from = (page - 1) * size;
      let seen = 0;
      for (const r of sorted) {
        if (!match.has(r)) {
          r.hidden = true;
          continue;
        }
        r.hidden = !(seen >= from && seen < from + size);
        seen++;
      }
      showing.textContent = n
        ? `Showing ${from + 1}–${Math.min(n, from + size)} of ${n} ${n === 1 ? "person" : "people"}`
        : "Showing 0 people";
      if (pager) {
        pager.hidden = pages <= 1;
        if (pageAt) pageAt.textContent = `${page} / ${pages}`;
      }
      for (const c of chips)
        c.setAttribute("aria-pressed", String(c.dataset.filter === filter));
      for (const s of sorts) {
        const on = s.dataset.sort === sortKey;
        const arrow = s.querySelector<HTMLElement>("[data-arrow]")!;
        arrow.textContent = on ? (dir > 0 ? "↑" : "↓") : "↕";
        arrow.style.color = on ? "#0f0f10" : "#c9cacd";
        s.parentElement!.setAttribute(
          "aria-sort",
          on ? (dir > 0 ? "ascending" : "descending") : "none",
        );
      }
      if (active) {
        active.hidden = !band;
        if (activeLabel) activeLabel.textContent = bandLabel;
      }
    };
    // The report panel (Nov 11): a finished person's row opens their report as they saw it; a modifier click still opens the run page in a new tab.
    const panel = document.querySelector<HTMLElement>("[data-view-panel]");
    const frame = panel?.querySelector<HTMLIFrameElement>("[data-view-frame]");
    const openView = (r: HTMLElement) => {
      const url = r.dataset.view;
      if (!panel || !frame || !url) return false;
      panel.hidden = false;
      document.body.style.overflow = "hidden";
      panel.querySelector<HTMLElement>("[data-view-name]")!.textContent =
        r.dataset.person ?? "";
      panel.querySelector<HTMLAnchorElement>("[data-view-details]")!.href =
        r.getAttribute("href") ?? "#";
      panel.querySelector<HTMLAnchorElement>("[data-view-open]")!.href =
        "/assessment-plan";
      // In the prototype a person's report is the individual results page.
      frame.src = "/assessment-plan";
      history.replaceState(
        null,
        "",
        `#view=${encodeURIComponent(url.split("view=")[1] ?? "")}`,
      );
      return true;
    };
    const closeView = () => {
      if (!panel || panel.hidden) return;
      panel.hidden = true;
      document.body.style.overflow = "";
      if (frame) frame.src = "about:blank";
      if (location.hash.startsWith("#view="))
        history.replaceState(null, "", location.pathname + location.search);
    };
    for (const r of rows)
      r.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
          return;
        if (openView(r)) e.preventDefault();
      });
    for (const b of panel?.querySelectorAll<HTMLElement>("[data-view-close]") ??
      [])
      b.addEventListener("click", closeView);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeView();
    });
    const deep = location.hash.match(/^#view=([0-9a-f-]{36})$/i)?.[1];
    if (deep) {
      const r = rows.find((x) =>
        (x.dataset.view ?? "").endsWith(`view=${deep}`),
      );
      if (r) openView(r);
    }
    for (const c of chips)
      c.addEventListener(
        "click",
        () => ((filter = c.dataset.filter ?? "all"), (page = 1), apply()),
      );
    pageSize?.addEventListener("change", () => ((page = 1), apply()));
    root
      .querySelector("[data-page-prev]")
      ?.addEventListener(
        "click",
        () => ((page = Math.max(1, page - 1)), apply()),
      );
    root
      .querySelector("[data-page-next]")
      ?.addEventListener("click", () => ((page = page + 1), apply()));
    for (const s of sorts)
      s.addEventListener("click", () => {
        const k = s.dataset.sort ?? "activity";
        dir =
          k === sortKey
            ? -dir
            : k === "activity" ||
                k === "completed" ||
                k === "level" ||
                k === "found" ||
                k === "tools" ||
                k === "source"
              ? -1
              : 1;
        sortKey = k;
        apply();
      });
    search?.addEventListener("input", () => ((page = 1), apply()));
    dept?.addEventListener("change", () => ((page = 1), apply()));
    // From the page: { band, label } filters to one band (an empty band clears it); { dept } picks a department in the select.
    root.addEventListener("people:filter", (e) => {
      const d = ((e as CustomEvent).detail ?? {}) as {
        band?: string;
        label?: string;
        dept?: string;
      };
      if (d.dept !== undefined && dept)
        dept.value = [...dept.options].some((o) => o.value === d.dept)
          ? d.dept
          : "all";
      if (d.band !== undefined) {
        band = d.band;
        bandLabel = d.label ?? "";
      }
      apply();
    });
    root
      .querySelector<HTMLButtonElement>("[data-active-clear]")
      ?.addEventListener("click", () => {
        band = "";
        bandLabel = "";
        apply();
        root.dispatchEvent(new CustomEvent("people:cleared"));
      });
    // "No one matches" offers the way back (Nov 24): the search, the department, the band and the status all cleared.
    root
      .querySelector<HTMLButtonElement>("[data-clear-filters]")
      ?.addEventListener("click", () => {
        if (search) search.value = "";
        const hadDept = !!dept && dept.value !== "all"; // a team row picked on the overview sets the department alone (PR review): clearing it clears that row too
        if (dept) dept.value = "all";
        const hadBand = !!band;
        band = "";
        bandLabel = "";
        filter = "all";
        page = 1;
        apply();
        if (hadBand || hadDept)
          root.dispatchEvent(new CustomEvent("people:cleared"));
        search?.focus();
      });
    apply();
  }
}

// ── The share dialog ──
function shareScript() {
  const invite = document.querySelector<HTMLDialogElement>("[data-invite]");
  if (invite) {
    // Opened from Share assessment it is the invite, whatever opened it on launch (Nov 24: it kept saying "You’re live" when reopened).
    const title = invite.querySelector<HTMLElement>("[data-invite-title]");
    const lead = invite.querySelector<HTMLElement>("[data-invite-lead]");
    // Only the launch's own "You’re live" (the modal that opened by itself) gives way; a page's own title, like the wizard's "Share the link", stays (PR review).
    const launched = invite.dataset.open === "1";
    for (const btn of document.querySelectorAll<HTMLElement>(
      "[data-invite-open]",
    ))
      btn.addEventListener("click", () => {
        if (launched) {
          if (title) title.textContent = "Share assessment";
          if (lead) lead.hidden = true;
        }
        invite.showModal();
      });
    invite.addEventListener("click", (e) => {
      if (e.target === invite) invite.close();
    });
    for (const btn of invite.querySelectorAll<HTMLElement>(
      "[data-copy-from]",
    )) {
      btn.addEventListener("click", async () => {
        const src = invite.querySelector<
          HTMLTextAreaElement | HTMLInputElement
        >(btn.dataset.copyFrom ?? "");
        const label = btn.querySelector<HTMLElement>("[data-copy-label]");
        try {
          await navigator.clipboard.writeText(src?.value ?? "");
          if (label) {
            const was = label.textContent;
            label.textContent = "Copied";
            window.setTimeout(() => (label.textContent = was), 1400);
          }
        } catch {
          src?.select();
        }
      });
    }
    // The Launch step: open once the confetti has had its moment.
    if (invite.dataset.open === "1")
      window.setTimeout(() => {
        if (!invite.open) invite.showModal();
      }, 900);
  }
}

// ── Departments: on a small screen, a picked department lands on its detail ──
function departmentsScript() {
  // On a phone or a tablet the detail sits under the list (Nov 24): picking a department lands on its detail, not back at the top.
  if (
    new URLSearchParams(location.search).has("dept") &&
    window.innerWidth < 1024
  ) {
    document
      .querySelector<HTMLElement>("[data-dept-detail]")
      ?.scrollIntoView({ block: "start" });
  }
}

// ── One campaign: the email preview scales to fit a narrow column ──
function campaignScript() {
  // Round 4: the email is laid out at 560px; on a narrower frame it is shown whole, scaled down, rather than cut at the right edge.
  {
    const wrap = document.querySelector<HTMLElement>("[data-email-wrap]");
    const frame = wrap?.querySelector<HTMLIFrameElement>("iframe");
    const NATURAL = 640;
    const fit = () => {
      if (!wrap || !frame) return;
      const w = wrap.clientWidth;
      if (w >= NATURAL) {
        frame.style.cssText = "";
        wrap.style.height = "";
        return;
      }
      const s = w / NATURAL;
      frame.style.cssText = `width:${NATURAL}px;height:${Math.round(560 / s)}px;transform:scale(${s});transform-origin:0 0;`;
      wrap.style.height = "560px";
    };
    fit();
    addEventListener("resize", fit);
  }
}

// ── Settings: the Leland setup frame, the brand reader, the policy reader, the time zone ──
function setupScript() {
  const fetch = offlineFetch;

  // The Leland setup frame (Nov 14; leland-frame.ts): the main app's own pages, staff only. They do every write on Leland's side and tell
  // this page what happened; this page checks the sender (origin and source), sizes the frame, and saves the answer here (api/leland-link).
  for (const frame of document.querySelectorAll<HTMLIFrameElement>(
    "iframe[data-leland-frame]",
  )) {
    const origin = frame.dataset.opsOrigin!;
    const companyId = frame.dataset.companyId!;
    const status = document.querySelector<HTMLElement>("[data-leland-status]");
    const save = async (body: Record<string, unknown>): Promise<boolean> => {
      try {
        const res = await fetch("/ai-inventory/api/leland-link", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ companyId, ...body }),
        });
        if (!res.ok) console.warn("leland-link", res.status, await res.text());
        return res.ok;
      } catch (err) {
        console.warn("leland-link", err);
        return false;
      }
    };
    // One save at a time, in the order the frame sent them: it sends a full list on load and after every change, so two close together must not land out of order and leave the older one saved.
    let last: Promise<unknown> = Promise.resolve();
    const inOrder = (body: Record<string, unknown>): Promise<boolean> => {
      const next = last.then(() => save(body));
      last = next;
      return next;
    };
    window.addEventListener("message", async (event) => {
      if (event.source !== frame.contentWindow) return; // each frame answers for itself
      const msg = readSetupMessage(event.origin, origin, event.data);
      if (!msg) return;
      if (msg.type === "resize") frame.style.height = `${msg.height}px`;
      else if (msg.type === "company-selected") {
        if (status) status.textContent = " · saving…";
        const ok = await inOrder({ kind: "company", company: msg.company });
        const name = document.querySelector<HTMLElement>(
          "[data-leland-company-name]",
        );
        if (ok && name) name.textContent = msg.company.name;
        if (status)
          status.textContent = ok ? " · saved" : " · not saved, try again";
      } else if (msg.type === "role-presets") {
        await inOrder({
          kind: "presets",
          urn: frame.dataset.urn,
          rolePresets: msg.rolePresets,
        });
      }
    });
  }
  // Tools: the card and its note follow the switch.
  for (const card of document.querySelectorAll<HTMLElement>(
    "[data-tool-card]",
  )) {
    const sw = card.querySelector<HTMLInputElement>("input.switch");
    const note = card.querySelector<HTMLElement>("[data-tool-note]");
    sw?.addEventListener("change", () => {
      const on = sw.checked;
      card.classList.toggle("bg-white", on);
      card.classList.toggle("border-[#ececed]", on);
      card.classList.toggle("bg-[#fafafa]", !on);
      card.classList.toggle("border-[#f4f4f5]", !on);
      if (note) note.textContent = on ? "Offered in the picker" : "Not offered";
    });
  }

  // The brand step (Nov 5): read the site (api/brand.ts), show the candidates, keep the preview live.
  const bf = document.querySelector<HTMLFormElement>("[data-brand-form]");
  if (bf) {
    const companyId = bf.dataset.company!;
    const website = bf.dataset.website ?? "";
    const status = bf.querySelector<HTMLElement>("[data-pull-status]");
    const pullBtn = bf.querySelector<HTMLButtonElement>("[data-pull-btn]");
    const grid = bf.querySelector<HTMLElement>("[data-logo-grid]")!;
    const none = bf.querySelector<HTMLElement>("[data-logo-none]");
    const pick = bf.querySelector<HTMLInputElement>("[data-logo-pick]")!;
    const fetchedAt = bf.querySelector<HTMLInputElement>("[data-fetched-at]")!;
    const file = bf.querySelector<HTMLInputElement>("[data-logo-file]")!;
    const pColor = bf.querySelector<HTMLInputElement>("[data-primary-color]")!;
    const pHex = bf.querySelector<HTMLInputElement>("[data-primary-hex]")!;
    const bColor = bf.querySelector<HTMLInputElement>(
      "[data-background-color]",
    )!;
    const bHex = bf.querySelector<HTMLInputElement>("[data-background-hex]")!;
    const palette = bf.querySelector<HTMLElement>("[data-palette]")!;
    const preview = bf.querySelector<HTMLElement>("[data-preview]")!;
    const pvLogo = bf.querySelector<HTMLImageElement>("[data-preview-logo]")!;
    const pvX = bf.querySelector<HTMLElement>("[data-preview-x]")!;

    // The preview sizes the logo by its shape (Nov 12): a picked or uploaded one is measured once it loads.
    const setPreviewLogo = (src: string | null) => {
      pvLogo.style.display = src ? "" : "none";
      pvX.style.display = src ? "" : "none";
      if (src && pvLogo.getAttribute("src") !== src) {
        delete pvLogo.dataset.shape;
        pvLogo.src = src;
      }
    };
    const fitPreviewLogo = () => {
      const shape =
        pvLogo.naturalWidth && pvLogo.naturalHeight
          ? logoShape(pvLogo.naturalWidth / pvLogo.naturalHeight)
          : null;
      if (shape) pvLogo.dataset.shape = shape;
      else delete pvLogo.dataset.shape;
    };
    pvLogo.addEventListener("load", fitPreviewLogo);
    if (pvLogo.complete && pvLogo.naturalWidth && !pvLogo.dataset.shape)
      fitPreviewLogo();
    const paint = () => {
      const p = parseColor(pHex.value.trim());
      const b = bHex.value.trim() ? parseColor(bHex.value.trim()) : null;
      if (p) pColor.value = toHex(p);
      if (b) bColor.value = toHex(b);
      preview.setAttribute(
        "style",
        brandVars({
          primary: p ? toHex(p) : null,
          background: b ? toHex(b) : null,
          website: null,
          logoFrom: null,
          confirmed: true,
          fetchedAt: null,
        }),
      );
      for (const el of palette.querySelectorAll<HTMLElement>(".pal"))
        el.classList.toggle("is-on", !!p && el.dataset.hex === toHex(p));
    };
    pHex.addEventListener("input", paint);
    bHex.addEventListener("input", paint);
    pColor.addEventListener(
      "input",
      () => ((pHex.value = pColor.value), paint()),
    );
    bColor.addEventListener(
      "input",
      () => ((bHex.value = bColor.value), paint()),
    );
    palette.addEventListener("click", (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>(".pal");
      if (el?.dataset.hex) ((pHex.value = el.dataset.hex), paint());
    });
    // Picking a logo tile: the radio and the hidden value the server reads; an upload previews and clears the pick.
    grid.addEventListener("change", () => {
      const on = grid.querySelector<HTMLInputElement>(
        'input[name="logo-choice"]:checked',
      );
      for (const opt of grid.querySelectorAll<HTMLElement>("[data-logo-opt]"))
        opt.classList.toggle("is-on", opt.contains(on));
      const src =
        on
          ?.closest("[data-logo-opt]")
          ?.querySelector("img")
          ?.getAttribute("src") ?? null;
      pick.value = on && on.value !== "current" && src ? src : "";
      setPreviewLogo(src);
    });
    file.addEventListener("change", () => {
      const f = file.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        pick.value = "";
        for (const opt of grid.querySelectorAll<HTMLElement>("[data-logo-opt]"))
          opt.classList.remove("is-on");
        setPreviewLogo(String(r.result));
        const nameOut = bf.querySelector<HTMLElement>("[data-logo-file-name]");
        if (nameOut) nameOut.textContent = `${f.name} · on the preview`;
      };
      r.readAsDataURL(f);
    });

    const addTile = (src: string, from: string, idx: number, on: boolean) => {
      const label = document.createElement("label");
      label.className = `logo-opt ${on ? "is-on" : ""}`;
      label.dataset.logoOpt = `found-${idx}`;
      label.innerHTML = `<input type="radio" name="logo-choice" value="found-${idx}" class="sr-only" ${on ? "checked" : ""} /><img alt="" /><span class="text-[12px] muted"></span>`;
      label.querySelector("img")!.src = src;
      label.querySelector("span")!.textContent =
        from === "clearbit"
          ? "From the web"
          : from === "logo-img" || from === "inline-svg"
            ? "From the site"
            : from === "og:image"
              ? "Share image"
              : "Site icon";
      grid.appendChild(label);
    };

    const pull = async () => {
      if (!website) return;
      if (status) status.textContent = " · reading…";
      if (pullBtn) pullBtn.disabled = true;
      try {
        const res = await fetch("/ai-inventory/api/brand", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ companyId, url: website }),
        });
        const d = (await res.json()) as {
          error?: string;
          logos?: { src: string; from: string }[];
          colors?: {
            primary: string | null;
            background: string | null;
            palette: string[];
          };
        };
        if (!res.ok || d.error) {
          if (status)
            status.textContent = ` · ${d.error ?? "couldn’t read it"}`;
          return;
        }
        for (const el of grid.querySelectorAll('[data-logo-opt^="found-"]'))
          el.remove();
        const hadLogo = !!grid.querySelector('[data-logo-opt="current"]');
        (d.logos ?? []).forEach((l, i) =>
          addTile(l.src, l.from, i, !hadLogo && i === 0),
        );
        if (none)
          none.textContent =
            d.logos?.length || hadLogo
              ? ""
              : "No logo found on the site. Upload one below.";
        if (!hadLogo && d.logos?.[0])
          ((pick.value = d.logos[0].src), setPreviewLogo(d.logos[0].src));
        const c = d.colors;
        if (c) {
          palette.innerHTML = "";
          for (const hex of c.palette) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "pal";
            b.dataset.hex = hex;
            b.style.background = hex;
            b.title = hex;
            b.setAttribute("aria-label", `Use ${hex}`);
            palette.appendChild(b);
          }
          // The site's accent stays a swatch to tap, never filled in (Nov 9: buttons stay black, the brand sparingly).
          if (c.background && (!bHex.value.trim() || bf.dataset.pull === "1"))
            bHex.value = c.background;
          paint();
        }
        fetchedAt.value = new Date().toISOString();
        if (status)
          status.textContent = ` · read ${(d.logos ?? []).length ? `${(d.logos ?? []).length} logo candidate${(d.logos ?? []).length === 1 ? "" : "s"}` : "no logo"} and ${c?.palette.length ?? 0} color${c?.palette.length === 1 ? "" : "s"}`;
      } catch {
        if (status) status.textContent = " · couldn’t read it";
      } finally {
        if (pullBtn) pullBtn.disabled = false;
      }
    };
    pullBtn?.addEventListener("click", () => void pull());
    paint();
    if (bf.dataset.pull === "1" || (website && !pHex.value.trim())) void pull();
  }

  // Settings (Nov 6): the note under each control follows the choice.
  const settings = document.querySelector<HTMLFormElement>("[data-settings]");
  if (settings) {
    const paintNotes = () => {
      for (const note of settings.querySelectorAll<HTMLElement>(
        "[data-note-for]",
      )) {
        const notes = JSON.parse(note.dataset.notes ?? "{}") as Record<
          string,
          string
        >;
        const on = settings.querySelector<HTMLInputElement>(
          `input[name="${note.dataset.noteFor}"]:checked`,
        );
        note.textContent = (on && notes[on.value]) || "";
      }
    };
    settings.addEventListener("change", paintNotes);
    paintNotes();
  }

  // The AI policy (Nov 6): Yes / Not yet; the upload or the paste read by api/policy.ts; the model's questions as editable cards; the hidden fields carry what the form saves.
  const pol = document.querySelector<HTMLElement>("[data-policy]");
  if (pol) {
    type Q = {
      id: string;
      text: string;
      options: { key: string; label: string }[];
      answer: string;
      why: string;
      source: string;
    };
    const KEYS = ["a", "b", "c", "d"];
    const el = <T extends HTMLElement>(sel: string) =>
      pol.querySelector<T>(sel)!;
    const yes = el("[data-policy-yes]"),
      none = el("[data-policy-none]"),
      intake = el("[data-pol-intake]"),
      reading = el("[data-pol-reading]"),
      status = el("[data-pol-status]"),
      err = el("[data-pol-error]"),
      result = el("[data-pol-result]");
    const list = el<HTMLOListElement>("[data-pol-qs]"),
      nameEl = el("[data-pol-name]"),
      metaEl = el("[data-pol-meta]"),
      summaryEl = el("[data-pol-summary]"),
      noteEl = el("[data-pol-note]");
    const fJson = el<HTMLInputElement>("[data-pol-json]"),
      fName = el<HTMLInputElement>("[data-pol-f-name]"),
      fText = el<HTMLInputElement>("[data-pol-f-text]"),
      fSource = el<HTMLInputElement>("[data-pol-f-source]"),
      fFile = el<HTMLInputElement>("[data-pol-f-filename]"),
      fModel = el<HTMLInputElement>("[data-pol-f-model]"),
      fClear = el<HTMLInputElement>("[data-pol-clear]");
    let qs: Q[] = [];
    try {
      qs = JSON.parse(pol.dataset.questions || "[]");
    } catch {
      qs = [];
    }

    const serialize = () => {
      fJson.value = JSON.stringify(qs);
      const n = qs.length;
      noteEl.textContent = n
        ? `These ${n} go into the wrap-up under Responsible use. People never see which answer is right; your report shows the share who got each one right.`
        : "No questions yet. Add one, or read the policy again.";
      metaEl.textContent = `${n} question${n === 1 ? "" : "s"}${fFile.value ? ` · ${fFile.value}` : ""}`;
    };
    const card = (q: Q, i: number): HTMLLIElement => {
      const li = document.createElement("li");
      li.className = "pol-q";
      li.style.animationDelay = `${i * 70}ms`;
      li.dataset.q = q.id;
      li.innerHTML = `<span class="pol-n">${i + 1}</span><textarea class="pol-text" rows="1" aria-label="Question ${i + 1}"></textarea><ul class="pol-opts"></ul><div class="pol-why"></div><div class="pol-src"></div><div class="pol-foot"><button type="button" class="pol-remove">Remove</button></div>`;
      const text = li.querySelector<HTMLTextAreaElement>(".pol-text")!;
      text.value = q.text;
      text.addEventListener("input", () => {
        q.text = text.value;
        serialize();
      });
      const ul = li.querySelector<HTMLUListElement>(".pol-opts")!;
      q.options.forEach((o) => {
        const row = document.createElement("li");
        row.className = "pol-opt";
        row.innerHTML = `<input type="radio" name="pol-ans-${q.id}" value="${o.key}" ${o.key === q.answer ? "checked" : ""} aria-label="The right answer" /><textarea class="pol-label" rows="1" aria-label="Choice ${o.key}"></textarea><span class="pol-right">Policy’s answer</span>`;
        const label = row.querySelector<HTMLTextAreaElement>(".pol-label")!;
        label.value = o.label;
        label.addEventListener("input", () => {
          o.label = label.value;
          serialize();
        });
        row
          .querySelector<HTMLInputElement>('input[type="radio"]')!
          .addEventListener("change", () => {
            q.answer = o.key;
            serialize();
          });
        ul.appendChild(row);
      });
      const why = li.querySelector<HTMLElement>(".pol-why")!;
      why.textContent = q.why;
      why.hidden = !q.why;
      const src = li.querySelector<HTMLElement>(".pol-src")!;
      src.textContent = q.source;
      src.hidden = !q.source;
      li.querySelector(".pol-remove")!.addEventListener("click", () => {
        qs = qs.filter((x) => x !== q);
        render();
      });
      return li;
    };
    const render = () => {
      list.innerHTML = "";
      qs.forEach((q, i) => list.appendChild(card(q, i)));
      serialize();
    };
    const show = (stage: "intake" | "reading" | "result") => {
      intake.hidden = stage !== "intake";
      reading.hidden = stage !== "reading";
      result.hidden = stage !== "result";
      err.hidden = true;
    };

    const STATUS = [
      "Reading your policy…",
      "Finding the rules people meet every week…",
      "Writing the questions…",
      "Checking each one against the policy…",
    ];
    let statusTimer = 0;
    const read = async (body: FormData) => {
      show("reading");
      let i = 0;
      status.textContent = STATUS[0]!;
      statusTimer = window.setInterval(() => {
        i = Math.min(i + 1, STATUS.length - 1);
        status.textContent = STATUS[i]!;
      }, 5000);
      try {
        body.set("companyId", pol.dataset.company!);
        const res = await fetch("/ai-inventory/api/policy", {
          method: "POST",
          body,
        });
        const d = (await res.json()) as {
          error?: string;
          name?: string;
          summary?: string;
          questions?: Q[];
          model?: string;
          text?: string;
          source?: string;
          filename?: string | null;
        };
        if (!res.ok || d.error || !d.questions?.length)
          throw new Error(d.error || "Nothing came back.");
        qs = d.questions;
        fName.value = d.name ?? "AI policy";
        fText.value = d.text ?? "";
        fSource.value = d.source ?? "paste";
        fFile.value = d.filename ?? "";
        fModel.value = d.model ?? "";
        fClear.value = "";
        nameEl.textContent = fName.value;
        summaryEl.textContent = d.summary ?? "";
        summaryEl.hidden = !d.summary;
        el("[data-pol-regen]").hidden =
          d.source !== "paste" &&
          !(d.filename && /\.(txt|md|markdown)$/i.test(d.filename));
        pol.dataset.hasText =
          fText.value && !fText.value.startsWith("[PDF:") ? "1" : "";
        render();
        show("result");
      } catch (e) {
        show("intake");
        err.textContent =
          e instanceof Error ? e.message : "Couldn’t read that.";
        err.hidden = false;
      } finally {
        window.clearInterval(statusTimer);
      }
    };
    const fileIn = el<HTMLInputElement>("[data-pol-file]");
    const drop = el("[data-drop]");
    const readFile = (f: File | undefined) => {
      if (!f) return;
      const b = new FormData();
      b.set("file", f);
      void read(b);
    };
    fileIn.addEventListener("change", () => readFile(fileIn.files?.[0]));
    for (const ev of ["dragenter", "dragover"])
      drop.addEventListener(ev, (e) => {
        e.preventDefault();
        drop.classList.add("is-over");
      });
    for (const ev of ["dragleave", "drop"])
      drop.addEventListener(ev, (e) => {
        e.preventDefault();
        drop.classList.remove("is-over");
      });
    drop.addEventListener("drop", (e) =>
      readFile((e as DragEvent).dataTransfer?.files?.[0]),
    );
    el("[data-pol-read]").addEventListener("click", () => {
      const t = el<HTMLTextAreaElement>("[data-pol-text]").value.trim();
      if (t.length < 40) {
        err.textContent = "Paste a bit more of the policy first.";
        err.hidden = false;
        return;
      }
      const b = new FormData();
      b.set("text", t);
      void read(b);
    });
    el("[data-pol-regen]").addEventListener("click", () => {
      const b = new FormData();
      b.set("text", fText.value);
      void read(b);
    });
    el("[data-pol-replace]").addEventListener("click", () => {
      show("intake");
    });
    el("[data-pol-add]").addEventListener("click", () => {
      let n = qs.length + 1;
      while (qs.some((q) => q.id === `q${n}`)) n++;
      qs.push({
        id: `q${n}`,
        text: "",
        options: KEYS.slice(0, 3).map((k) => ({ key: k, label: "" })),
        answer: "a",
        why: "",
        source: "",
      });
      render();
      list
        .querySelector<HTMLInputElement>(".pol-q:last-child .pol-text")
        ?.focus();
    });
    for (const r of pol.querySelectorAll<HTMLInputElement>(
      'input[name="policy"]',
    ))
      r.addEventListener("change", () => {
        const on =
          pol.querySelector<HTMLInputElement>('input[name="policy"]:checked')
            ?.value === "yes";
        yes.hidden = !on;
        none.hidden = on;
      });
    // Leaving the Yes side with the intake open and questions saved means Replace was pressed and nothing read: the saved set stays (the hidden fields still carry it).
    if (qs.length) render();
    else serialize();
  }

  // Launch (Nov 6): the real cover scaled into the frame; the due date and its pills; confetti on arrival.
  const screen = document.querySelector<HTMLElement>("[data-preview-screen]");
  if (screen) {
    const fit = () => {
      const k = screen.clientWidth / 1280;
      screen.style.setProperty("--pv-scale", String(k));
      screen.style.setProperty("--pv-h", `${Math.round(860 * k)}px`);
    };
    fit();
    window.addEventListener("resize", fit);
  }
  // The due date (Nov 12): the browser's own zone goes into the form; with nothing saved yet the date is a week from today here, not in Pacific; the pills set the date; the line says the exact moment.
  const dueForm = document.querySelector<HTMLFormElement>("[data-due-form]");
  if (dueForm) {
    const due = dueForm.querySelector<HTMLInputElement>("[data-due]")!;
    const time = dueForm.querySelector<HTMLInputElement>("[data-time]")!;
    const tzField = dueForm.querySelector<HTMLInputElement>("[data-tz]")!;
    const tzName = dueForm.querySelector<HTMLElement>("[data-tz-name]")!;
    const out = dueForm.querySelector<HTMLElement>("[data-days-out]")!;
    const pills = [
      ...dueForm.querySelectorAll<HTMLButtonElement>("[data-days]"),
    ];
    const zone = (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      } catch {
        return "";
      }
    })();
    if (zone) {
      tzField.value = zone;
      tzName.textContent = zone.replace(/_/g, " ");
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (dueForm.dataset.fresh === "1") {
      const d = new Date(today);
      d.setDate(d.getDate() + 7);
      due.value = iso(d);
      due.min = iso(today);
    }
    const paint = () => {
      const d = new Date(`${due.value}T${time.value || "23:59"}:00`);
      const days = Math.round(
        (new Date(`${due.value}T00:00:00`).getTime() - today.getTime()) /
          86400000,
      );
      if (Number.isNaN(days) || Number.isNaN(d.getTime())) {
        out.textContent = "";
        return;
      }
      const when = d
        .toLocaleString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
          timeZoneName: "short",
        })
        .replace(/,\s(\d)/, " at $1");
      out.innerHTML = `Due <b>${when}</b> · ${days} day${days === 1 ? "" : "s"} to complete`;
      for (const p of pills)
        p.classList.toggle("is-on", Number(p.dataset.days) === days);
    };
    for (const p of pills)
      p.addEventListener("click", () => {
        const d = new Date(today);
        d.setDate(d.getDate() + Number(p.dataset.days));
        due.value = iso(d);
        paint();
      });
    due.addEventListener("input", paint);
    time.addEventListener("input", paint);
    paint();
  }
}

// ── People: a department passed in the URL (from a department's "See people" link) picks it in the filter ──
function peopleDeptFromUrl() {
  const want = new URLSearchParams(location.search).get("dept");
  const sel = document.querySelector<HTMLSelectElement>(
    "[data-people] [data-dept]",
  );
  if (!want || !sel) return;
  const opt = [...sel.options].find(
    (o) =>
      o.value.toLowerCase() === want ||
      o.value.toLowerCase().replace(/[^a-z0-9]+/g, "-") === want,
  );
  if (!opt) return;
  sel.value = opt.value;
  sel.dispatchEvent(new Event("change", { bubbles: true }));
}

// For the Campaigns modal, which shows a campaign's page outside its own route.
export function runCampaignScripts() {
  campaignScript();
}

const PAGE_SCRIPTS: Record<AdminPage, (() => void)[]> = {
  overview: [
    indexScript,
    spreadScript,
    usageScript,
    sentimentScript,
    peopleScript,
    shareScript,
  ],
  // indexScript and spreadScript drive the report cards copied onto this tab
  // (the teams table and the two spread charts).
  departments: [indexScript, spreadScript, departmentsScript, shareScript],
  people: [peopleScript, shareScript, peopleDeptFromUrl],
  campaigns: [shareScript],
  campaign: [campaignScript, shareScript],
  settings: [setupScript],
};

// The tab each page lights up in the bar, by the end of the admin app's own URL for it.
const TAB_SUFFIX: Record<AdminPage, string> = {
  overview: "",
  departments: "/departments",
  people: "/runs",
  campaigns: "/campaigns",
  campaign: "/campaigns",
  settings: "/setup",
};

/**
 * Start a page's scripts once its markup is in the DOM, and make the admin
 * app's own links move between the prototype's copies of its pages. Safe to
 * call twice on the same root.
 */
export function initBehaviors(
  root: HTMLElement,
  page: AdminPage,
  navigate: (to: string) => void,
): void {
  if (root.dataset.behaviors) return;
  root.dataset.behaviors = "1";
  // The bar is the same markup on every page: mark this page's tab.
  for (const a of root.querySelectorAll<HTMLAnchorElement>(
    ".adm-tabs a[data-href], .adm-right a[data-href]",
  )) {
    const on = new RegExp(`/c/[^/]+${TAB_SUFFIX[page]}$`).test(
      a.dataset.href ?? "",
    );
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  // Links between the admin app's pages go to their copies here; give each its
  // real address so it can also be opened in a new tab.
  for (const a of root.querySelectorAll<HTMLAnchorElement>("a[data-href]")) {
    const to = prototypePath(a.dataset.href ?? "", page);
    if (to) a.setAttribute("href", to);
  }
  root.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>(
      "a[data-href]",
    );
    if (!a) return;
    const to = prototypePath(a.dataset.href ?? "", page);
    if (to && (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) return; // a new tab or window: the browser's own
    const handled = e.defaultPrevented; // e.g. the people table opened its side panel
    e.preventDefault();
    if (to && !handled) navigate(to);
  });
  // Forms here have nowhere to post to (the original stops them inline).
  root.addEventListener("submit", (e) => {
    const form = e.target as HTMLFormElement;
    if (form.getAttribute("method") !== "dialog") e.preventDefault();
  });
  shellScript();
  for (const run of PAGE_SCRIPTS[page]) run();
}
