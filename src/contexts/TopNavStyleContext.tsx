import { createContext, useContext, useState, type ReactNode } from "react";

// Which top navbar to render on the customer experience:
//   "classic"  — the original Leland top nav (text links + avatar dropdown)
//   "linkedin" — the LinkedIn-style icon nav (stacked icon items + search)
// Defaults to "linkedin" — the alt-nav is now the default experience; the
// classic nav is opt-in via the "Switch to Classic nav" toggle in the profile
// dropdown / Account admin panel.
export type TopNavStyle = "classic" | "linkedin";

interface TopNavStyleContextValue {
  style: TopNavStyle;
  setStyle: (v: TopNavStyle) => void;
  toggle: () => void;
  showNavLabels: boolean;
  setShowNavLabels: (v: boolean) => void;
  // Individual "modality" nav items shown between My Leland and Messages, each
  // toggled from the Navigation admin dropdown. Livestreams + Leland+ default on,
  // Jobs defaults off.
  showLivestreams: boolean;
  setShowLivestreams: (v: boolean) => void;
  showLelandPlus: boolean;
  setShowLelandPlus: (v: boolean) => void;
  showJobs: boolean;
  setShowJobs: (v: boolean) => void;
  showBrowse: boolean;
  setShowBrowse: (v: boolean) => void;
  searchBarColor: "gray" | "white";
  setSearchBarColor: (v: "gray" | "white") => void;
  searchBarWidthMode: "mirror" | "midpoint" | "fill";
  setSearchBarWidthMode: (v: "mirror" | "midpoint" | "fill") => void;
  // Classic-nav feed + post-detail frame: false = feed/sidebars centered within
  // 1280 (default), true = pushed to the window edges (edge-to-edge). Toggled
  // from the Navigation admin dropdown.
  feedEdgeToEdge: boolean;
  setFeedEdgeToEdge: (v: boolean) => void;
  // Hides every top-nav selection (links/icon group, search bar) except the
  // logo on the left and the profile avatar on the right. On by default;
  // toggled from the Program Hub prototype-options menu.
  hideNavSelections: boolean;
  setHideNavSelections: (v: boolean) => void;
}

const TopNavStyleContext = createContext<TopNavStyleContextValue>({
  style: "linkedin",
  setStyle: () => {},
  toggle: () => {},
  showNavLabels: true,
  setShowNavLabels: () => {},
  showLivestreams: true,
  setShowLivestreams: () => {},
  showLelandPlus: true,
  setShowLelandPlus: () => {},
  showJobs: true,
  setShowJobs: () => {},
  showBrowse: true,
  setShowBrowse: () => {},
  searchBarColor: "gray",
  setSearchBarColor: () => {},
  searchBarWidthMode: "midpoint",
  setSearchBarWidthMode: () => {},
  feedEdgeToEdge: false,
  setFeedEdgeToEdge: () => {},
  hideNavSelections: false,
  setHideNavSelections: () => {},
});

// v2: the default flipped to "linkedin" (alt-nav is now the default experience).
// Bumped so stale "classic" values written by the old (no-op, path-based) toggle
// don't force the classic nav on load.
const STORAGE_KEY = "prototype-topnav-style-v2";
const LABELS_STORAGE_KEY = "prototype-topnav-labels";
const LIVESTREAMS_STORAGE_KEY = "prototype-topnav-livestreams";
const LELANDPLUS_STORAGE_KEY = "prototype-topnav-lelandplus";
const JOBS_STORAGE_KEY = "prototype-topnav-jobs";
const BROWSE_STORAGE_KEY = "prototype-topnav-browse";
const SEARCH_COLOR_STORAGE_KEY = "prototype-searchbar-color";
const SEARCH_WIDTH_MODE_STORAGE_KEY = "prototype-searchbar-width-mode";
const FEED_EDGE_STORAGE_KEY = "prototype-feed-edge-to-edge";
const HIDE_NAV_SELECTIONS_STORAGE_KEY = "prototype-topnav-hide-selections";

export function TopNavStyleProvider({ children }: { children: ReactNode }) {
  const [style, setStyleState] = useState<TopNavStyle>(() => {
    // Alt-nav (LinkedIn) is the default; only an explicit "classic" opts out.
    return localStorage.getItem(STORAGE_KEY) === "classic" ? "classic" : "linkedin";
  });
  const [showNavLabels, setShowNavLabelsState] = useState<boolean>(() => {
    // Labels shown by default; only an explicit "0" hides them.
    return localStorage.getItem(LABELS_STORAGE_KEY) !== "0";
  });
  const [showLivestreams, setShowLivestreamsState] = useState<boolean>(() => {
    // On by default; only an explicit "0" hides it.
    return localStorage.getItem(LIVESTREAMS_STORAGE_KEY) !== "0";
  });
  const [showLelandPlus, setShowLelandPlusState] = useState<boolean>(() => {
    // On by default; only an explicit "0" hides it.
    return localStorage.getItem(LELANDPLUS_STORAGE_KEY) !== "0";
  });
  const [showJobs, setShowJobsState] = useState<boolean>(() => {
    return localStorage.getItem(JOBS_STORAGE_KEY) !== "0";
  });
  const [showBrowse, setShowBrowseState] = useState<boolean>(() => {
    return localStorage.getItem(BROWSE_STORAGE_KEY) !== "0";
  });
  const [searchBarColor, setSearchBarColorState] = useState<"gray" | "white">(() => {
    return localStorage.getItem(SEARCH_COLOR_STORAGE_KEY) === "white" ? "white" : "gray";
  });
  const [searchBarWidthMode, setSearchBarWidthModeState] = useState<"mirror" | "midpoint" | "fill">(() => {
    const stored = localStorage.getItem(SEARCH_WIDTH_MODE_STORAGE_KEY);
    return stored === "mirror" || stored === "fill" ? stored : "midpoint";
  });
  const [feedEdgeToEdge, setFeedEdgeToEdgeState] = useState<boolean>(() => {
    // Centered (constrained) by default; only an explicit "1" pushes to edges.
    return localStorage.getItem(FEED_EDGE_STORAGE_KEY) === "1";
  });
  const [hideNavSelections, setHideNavSelectionsState] = useState<boolean>(() => {
    // Shown by default; only an explicit "1" hides the nav selections. The
    // siloed Program Hub experience opts into hiding via its own toggle.
    return localStorage.getItem(HIDE_NAV_SELECTIONS_STORAGE_KEY) === "1";
  });
  const setStyle = (v: TopNavStyle) => {
    localStorage.setItem(STORAGE_KEY, v);
    setStyleState(v);
  };

  const setShowNavLabels = (v: boolean) => {
    localStorage.setItem(LABELS_STORAGE_KEY, v ? "1" : "0");
    setShowNavLabelsState(v);
  };

  const setShowLivestreams = (v: boolean) => {
    localStorage.setItem(LIVESTREAMS_STORAGE_KEY, v ? "1" : "0");
    setShowLivestreamsState(v);
  };

  const setShowLelandPlus = (v: boolean) => {
    localStorage.setItem(LELANDPLUS_STORAGE_KEY, v ? "1" : "0");
    setShowLelandPlusState(v);
  };

  const setShowJobs = (v: boolean) => {
    localStorage.setItem(JOBS_STORAGE_KEY, v ? "1" : "0");
    setShowJobsState(v);
  };

  const setShowBrowse = (v: boolean) => {
    localStorage.setItem(BROWSE_STORAGE_KEY, v ? "1" : "0");
    setShowBrowseState(v);
  };

  const setSearchBarColor = (v: "gray" | "white") => {
    localStorage.setItem(SEARCH_COLOR_STORAGE_KEY, v);
    setSearchBarColorState(v);
  };

  const setSearchBarWidthMode = (v: "mirror" | "midpoint" | "fill") => {
    localStorage.setItem(SEARCH_WIDTH_MODE_STORAGE_KEY, v);
    setSearchBarWidthModeState(v);
  };

  const setFeedEdgeToEdge = (v: boolean) => {
    localStorage.setItem(FEED_EDGE_STORAGE_KEY, v ? "1" : "0");
    setFeedEdgeToEdgeState(v);
  };

  const setHideNavSelections = (v: boolean) => {
    localStorage.setItem(HIDE_NAV_SELECTIONS_STORAGE_KEY, v ? "1" : "0");
    setHideNavSelectionsState(v);
  };

  const toggle = () => setStyle(style === "linkedin" ? "classic" : "linkedin");

  return (
    <TopNavStyleContext.Provider value={{ style, setStyle, toggle, showNavLabels, setShowNavLabels, showLivestreams, setShowLivestreams, showLelandPlus, setShowLelandPlus, showJobs, setShowJobs, showBrowse, setShowBrowse, searchBarColor, setSearchBarColor, searchBarWidthMode, setSearchBarWidthMode, feedEdgeToEdge, setFeedEdgeToEdge, hideNavSelections, setHideNavSelections }}>
      {children}
    </TopNavStyleContext.Provider>
  );
}

export function useTopNavStyle() {
  return useContext(TopNavStyleContext);
}
