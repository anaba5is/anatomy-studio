import { preserveLanguage } from './translations/language.ts';
import { canonicalPart } from "./male-duplicates.ts";
import { missingVesselSource, type Atlas, type ClipAxis, type Concept, type Part, type SceneState, type Sex, type SystemId } from "./anatomy.ts";
import { commonGroups } from "./common-names.ts";
import { clearMoves } from "./dissection.ts";

export type ComparePresetId = "pelvis-bones" | "skeleton" | "pelvic-organs" | "thorax" | "abdomen";

export function parseComparePreset(param: string | null): ComparePresetId | null {
  if (param === null) return null;
  const norm = param.trim().toLowerCase();
  if (norm === "skeleton" || norm === "bones") return "skeleton";
  if (norm === "pelvic-organs" || norm === "viscera" || norm === "pelvis-organs")
    return "pelvic-organs";
  if (norm === "thorax" || norm === "lungs") return "thorax";
  if (norm === "abdomen") return "abdomen";
  return "pelvis-bones";
}

// A shared link names the plane. The app stores the axis it moves along.
const sectionPlanes: [string, ClipAxis][] = [["axial", "y"], ["coronal", "z"], ["sagittal", "x"]];
export const parseSection = (param: string | null) =>
  sectionPlanes.find(([name]) => name === param?.trim().toLowerCase())?.[1] ?? null;
export const sectionName = (axis: ClipAxis) => sectionPlanes.find((plane) => plane[1] === axis)![0];

// During a switch the old scene may refer to a guide, a lesson or the
// other reference body. Never dereference it against an incomplete catalog.
export function activeSystems(scene: SceneState, parts: Map<string, Part>): SystemId[] {
  const ids = scene.isolate ? scene.selected : scene.only;
  if (!ids) return scene.visible;
  const systems = new Set<SystemId>();
  for (const id of ids) {
    const part = parts.get(id);
    if (part) systems.add(part.system);
  }
  return Array.from(systems);
}

export function focusSelection(s: SceneState, chosen: Concept): SceneState {
  const keepLayout = s.dissection && !s.isolate && s.explode < 1;
  return {
    ...s,
    ...(keepLayout || s.isolate
      ? {}
      : { ...clearMoves, moveParts: false, dissection: false, explode: 0 }),
    selected: chosen.elements,
    pan: false,
    focus: [...chosen.elements],
    rotate: false,
    reset: s.reset + 1,
  };
}

export function sanitizePins(value: unknown): Record<Sex, Concept[]> {
  const result: Record<Sex, Concept[]> = { male: [], female: [] };
  if (!value || typeof value !== "object") return result;
  for (const sex of ["male", "female"] as const) {
    const entries = (value as Record<string, unknown>)[sex];
    if (!Array.isArray(entries)) continue;
    result[sex] = entries.filter(
      (c) =>
        c &&
        typeof c.id === "string" &&
        typeof c.name === "string" &&
        Array.isArray(c.elements) &&
        c.elements.length > 0 &&
        c.elements.every((id: unknown) => typeof id === "string"),
    );
  }
  return result;
}

export function lookupSelection(atlas: Atlas, key: string): Concept | undefined {
  if (!key) return;
  const part = atlas.parts.find((p) => p.id === canonicalPart(key));
  // A teaching diagram can share its ID with its mesh. Keep the qualifier
  // added by withGuides when a fitted anatomical path also exists.
  if (part?.id.startsWith('GUIDE:')) {
    const diagram = atlas.concepts.find(c => c.id === part.id && c.elements.length === 1 && c.elements[0] === part.id);
    if (diagram) return diagram;
  }
  if (part) return { id: part.conceptId, name: part.name, elements: [part.id] };
  return atlas.concepts.find((c) => c.id === key) ?? commonGroups(atlas).find((c) => c.id === key);
}

// Stored concept names can predate a source correction. Use current metadata
// while keeping intentionally partial selections (e.g. a single muscle head).
export function resolvePin(atlas: Atlas, saved: Concept): Concept | undefined {
  saved = { ...saved, elements: [...new Set(saved.elements.map(canonicalPart))] };
  if (missingVesselSource(atlas, saved)) return;
  if (saved.elements.length === 1) {
    const current = atlas.concepts.find((c) => c.id === saved.id);
    if (current?.elements.length === 1) return current;
    return lookupSelection(atlas, saved.elements[0]);
  }
  const available = new Set(atlas.parts.map((p) => p.id));
  if (!saved.elements.every((id) => available.has(id))) return;
  const current = atlas.concepts.find((c) => c.id === saved.id);
  if (
    current &&
    current.elements.length === saved.elements.length &&
    current.elements.every((id) => saved.elements.includes(id))
  )
    return current;
  return saved;
}

// Structure links encode a single source ID, never the user's session,
// progress, hidden parts, query history, or incidental camera offsets.
export function selectionKey(atlas: Atlas, selection: Concept): string | null {
  if (missingVesselSource(atlas, selection)) return null;
  if (selection.elements.length === 1) {
    const [id] = selection.elements;
    // A single surface can stand for more than one named structure. A link
    // to the cecum, for example, must reopen its own card and quiz answer.
    const part = atlas.parts.find(p => p.id === id);
    if (part && part.name.toLowerCase() !== selection.name.toLowerCase()) {
      const match = atlas.concepts.find(c => c.id === selection.id);
      if (match?.name === selection.name && match.elements.length === 1 && match.elements[0] === id) return match.id;
    }
    return id;
  }
  const resolved = lookupSelection(atlas, selection.id);
  if (!resolved || resolved.elements.length !== selection.elements.length) return null;
  const members = new Set(resolved.elements);
  return selection.elements.every((id) => members.has(id)) ? selection.id : null;
}

export function structureURL(
  href: string,
  key: string,
  sex: Sex,
  bones: boolean,
  isolate: boolean,
) {
  const url = new URL(href);
  url.search = "";
  preserveLanguage(href, url);
  url.hash = "";
  url.searchParams.set("body", sex);
  if (bones) url.searchParams.set("model", "bonehub");
  url.searchParams.set("structure", key);
  if (isolate) url.searchParams.set("isolate", "1");
  return url.href;
}

// Resolve shared IDs once, before building any neighbor lists. An invalid
// entry must not quietly turn a shared assessment into a different one.
export function resolveSpotter(atlas: Atlas, raw: string): Concept[] {
  const keys = [...new Set(raw.split(',').map(key => key.trim()).filter(Boolean))];
  if (keys.length > atlas.parts.length + atlas.concepts.length) return [];
  const result: Concept[] = [];
  const seen = new Set<string>();
  for (const key of keys) {
    const c = lookupSelection(atlas, key);
    if (!c) return [];
    const identity = c.elements.join(',');
    if (!seen.has(identity)) result.push(c);
    seen.add(identity);
  }
  return result;
}

export function spotterURL(
  href: string,
  keys: string[],
  sex: Sex,
  recall = false,
  bones = false,
) {
  const url = new URL(href);
  url.search = "";
  preserveLanguage(href, url);
  url.hash = "";
  url.searchParams.set("body", sex);
  if (bones) url.searchParams.set("model", "bonehub");
  url.searchParams.set("spotter", keys.join(","));
  if (recall) url.searchParams.set("quiz", "recall");
  return url.href;
}

// Leave room for labels without consuming nearly the entire pane on a phone.
export function comparisonFraming(width: number, height: number) {
  const side = Math.min(16, width * 0.05);
  return {
    left: side,
    right: side,
    top: Math.min(48, height * 0.18),
    bottom: Math.min(52, height * 0.17),
  };
}
