// The Leland setup frame (Nov 14; docs/ai-snapshot/main-app-reply.md and
// main-app-frame.md): two main-app pages embedded in the setup wizard, the
// company picker (step 1) and the role presets (step 3). Every write to the
// main app happens inside them; they tell this page what happened with
// postMessage, and the page saves that here through
// POST /ai-inventory/api/leland-link. Shared by the page, its script and the
// endpoint, so the origin and the message checks are written once.

/** Every message from the frame carries this. */
export const SETUP_SOURCE = "leland-assessment-setup";

/** The Leland ops app the frames are served from: the local one under `astro dev` (served on apps.local.leland-staging.com:4321, `pnpm run dev:leland`). */
export const lelandOpsOrigin = (dev: boolean): string =>
  dev
    ? "https://coach.local.leland-staging.com:4000"
    : "https://ops.joinleland.com";

export const companyFrameUrl = (origin: string, urn: string | null): string =>
  `${origin}/embed/ai-assessments/company${urn ? `?companyUrn=${encodeURIComponent(urn)}` : ""}`;
export const rolesFrameUrl = (origin: string, urn: string): string =>
  `${origin}/embed/ai-assessments/roles?companyUrn=${encodeURIComponent(urn)}`;

export interface LelandCompany {
  urn: string;
  name: string;
}
/** A Leland content tag a role offers as a work area (main-app-frame.md section 3). The id is stable across renames: answers are keyed by it. */
export interface OptionalTag {
  id: string;
  name: string;
}
export interface RolePreset {
  id: string;
  name: string;
  /** One of Leland's built-in roles (fixed ids in every environment, main-app-frame.md section 5). The frame sends only the eleven setup offers. */
  builtin: boolean;
  /** Whether people at the company can pick it: a built-in only while it's switched on in the roles frame (Nov 24), a company's own role always. Missing on a built-in counts as off. */
  offered: boolean;
  /** The role's work areas: the four general ones (GENERAL_TAG_IDS) unless removed, then whatever the implementor added. Alphabetical as sent. */
  optionalTags: OptionalTag[];
}

/**
 * The four general work areas every role starts with, created with the same ids in every environment
 * (main-app-frame.md section 3). They're the survey's universal rows for a role that carries them;
 * an implementor can remove one from a role.
 */
export const GENERAL_TAG_IDS: readonly string[] = [
  "77cf3ea7-b270-4ace-9fd6-248c19ae0183",
  "e5c5c24b-0459-4bfb-b321-bf90bea7b90f",
  "fb689426-4ffa-451b-8981-9045b4a6cfe4",
  "4378572e-0fb6-4ef9-9dc7-c65c25b00f46",
];
export const isGeneralTag = (id: string): boolean =>
  GENERAL_TAG_IDS.includes(id);

export type SetupMessage =
  | { type: "ready" }
  | { type: "resize"; height: number }
  | { type: "company-selected"; company: LelandCompany }
  | { type: "role-presets"; rolePresets: RolePreset[] };

const MAX_PRESETS = 300;
const text = (v: unknown, max: number): string | null =>
  typeof v === "string" && v.trim() && v.length <= max ? v.trim() : null;

/** A company as sent: a urn and a name, both short strings. */
export function cleanCompany(v: unknown): LelandCompany | null {
  const c = v as Record<string, unknown> | null;
  const urn = text(c?.urn, 200);
  const name = text(c?.name, 200);
  return urn && name ? { urn, name } : null;
}

const MAX_TAGS = 40;

/** A role's optional tags as sent; absent counts as none. Null when malformed. */
function cleanTags(v: unknown): OptionalTag[] | null {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > MAX_TAGS) return null;
  const out: OptionalTag[] = [];
  const seen = new Set<string>();
  for (const x of v) {
    const t = x as Record<string, unknown> | null;
    const id = text(t?.id, 200);
    const name = text(t?.name, 120);
    if (!id || !name) return null;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, name });
  }
  return out;
}

/** The role list as sent: one or more roles, ids unique. Never empty (built-ins always come first), so an empty list is refused rather than wiping the cache. */
export function cleanPresets(v: unknown): RolePreset[] | null {
  if (!Array.isArray(v) || !v.length || v.length > MAX_PRESETS) return null;
  const out: RolePreset[] = [];
  const seen = new Set<string>();
  for (const x of v) {
    const r = x as Record<string, unknown> | null;
    const id = text(r?.id, 200);
    const name = text(r?.name, 200);
    const optionalTags = cleanTags(r?.optionalTags);
    if (!id || !name || !optionalTags || seen.has(id)) return null;
    seen.add(id);
    out.push({
      id,
      name,
      builtin: r?.builtin === true,
      offered: r?.builtin !== true || r?.offered === true,
      optionalTags,
    });
  }
  return out;
}

/** A message from the frame, or null for anything else: the wrong origin, the wrong source, or a shape that doesn't check out. */
export function readSetupMessage(
  origin: string,
  expectedOrigin: string,
  data: unknown,
): SetupMessage | null {
  if (origin !== expectedOrigin) return null;
  const d = data as Record<string, unknown> | null;
  if (!d || typeof d !== "object" || d.source !== SETUP_SOURCE) return null;
  if (d.type === "ready") return { type: "ready" };
  if (d.type === "resize")
    return typeof d.height === "number" &&
      Number.isFinite(d.height) &&
      d.height > 0
      ? { type: "resize", height: Math.min(Math.ceil(d.height), 5000) }
      : null;
  if (d.type === "company-selected") {
    const company = cleanCompany(d.company);
    return company ? { type: "company-selected", company } : null;
  }
  if (d.type === "role-presets") {
    const rolePresets = cleanPresets(d.rolePresets);
    return rolePresets ? { type: "role-presets", rolePresets } : null;
  }
  return null;
}
