import type { Atlas, Concept, Part } from './anatomy.ts';

export type OntologyScheme = 'fma' | 'uberon';

export interface OntologyMatch {
  concept: Concept;
  parts: Part[];
}

export interface PartProvenance {
  source: string;
  license: string;
  shareAlike: boolean;
}

const FMA_RE = /^fma[:_\s-]?(\d+)$/i;
const UBERON_RE = /^uberon[:_\s-]?(\d+)$/i;
const HRA_RE = /^hra:(.+)$/i;
const DIGITS_RE = /^\d+$/;

/**
 * Curated FMA-to-female concept cross-map for major organs and structures
 * whose female atlas manifests use HuBMAP HRA or FIT concept IDs.
 */
export const FMA_TO_FEMALE_CONCEPTS: Readonly<Record<string, readonly string[]>> = {
  FMA7088: ['HRA:heart'],
  FMA7197: ['HRA:liver'],
  FMA7203: ['HRA:kidney'],
  FMA7205: ['HRA:left_kidney'],
  FMA7204: ['HRA:right_kidney'],
  FMA7195: ['HRA:lungs'],
  FMA7310: ['HRA:left_lungs_L'],
  FMA7309: ['HRA:lungs_R'],
  FMA7196: ['HRA:spleen'],
  FMA7198: ['HRA:pancreas'],
  FMA15900: ['HRA:urinary_bladder'],
  FMA7148: ['FIT:stomach'],
  FMA50801: ['HRA:brain'],
  FMA7394: ['HRA:trachea', 'HRA:trachea_of_respiratory_system'],
  FMA7199: ['HRA:colon'],
  FMA7201: ['HRA:colon'],
  FMA14543: ['HRA:colon'],
  FMA7200: ['HRA:small_intestine'],
  FMA17558: ['HRA:uterus'],
  FMA7209: ['HRA:ovary'],
  FMA18245: ['HRA:fallopian_tube'],
  FMA19949: ['HRA:vagina'],
  FMA7202: ['HRA:gallbladder'],
  FMA7194: ['HRA:gallbladder'],
  FMA3768: ['HRA:aortic_arch'],
  FMA3734: ['HRA:aorta'],
  FMA3736: ['HRA:ascending_aorta'],
  FMA3786: ['HRA:descending_aorta'],
  FMA7131: ['FIT:esophagus'],
  FMA13295: ['FIT:diaphragm'],
  FMA9603: ['FIT:thyroid-female'],
  FMA9604: ['FIT:adrenals'],
  FMA9607: ['HRA:thymus'],
  FMA55097: ['HRA:larynx'],
  FMA7647: ['HRA:spinal_cord'],
  FMA7163: ['HRA:skin'],
  FMA7485: ['HRA:sternum'],
  FMA16202: ['HRA:sacrum'],
  FMA14544: ['HRA:rectum'],
  FMA7206: ['HRA:duodenum'],
  FMA7207: ['HRA:jejenum'],
  FMA7208: ['HRA:ileum'],
  FMA14545: ['HRA:ascending_colon'],
  FMA14546: ['HRA:transverse_colon'],
  FMA14547: ['HRA:descending_colon'],
  FMA14548: ['HRA:sigmoid_colon'],
  FMA4720: ['HRA:superior_vena_cava'],
  FMA10951: ['HRA:inferior_vena_cava'],
  FMA8615: ['HRA:pulmonary_trunk'],
  FMA9605: ['HRA:mammary_gland'],
  FMA54448: ['HRA:eyes'],
};

/**
 * Normalizes an ontology identifier (FMA, UBERON, HRA, or exact concept ID)
 * to the canonical form used in Anatomy Studio manifests.
 */
export function normalizeOntologyCode(raw: string, scheme?: OntologyScheme): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const fma = FMA_RE.exec(trimmed);
  if (fma) return `FMA${fma[1]}`;

  const uberon = UBERON_RE.exec(trimmed);
  if (uberon) return `UBERON:${uberon[1]}`;

  const hra = HRA_RE.exec(trimmed);
  if (hra) return `HRA:${hra[1].trim()}`;

  if (DIGITS_RE.test(trimmed)) {
    if (scheme === 'fma') return `FMA${trimmed}`;
    if (scheme === 'uberon') return `UBERON:${trimmed}`;
  }

  return trimmed;
}

/**
 * Normalizes an anatomical structure name for cross-atlas fallback matching
 * (for example, matching "left kidney" with "Kidney (left)").
 */
export function normalizeAnatomyName(name: string): string {
  let clean = name.trim().toLowerCase();
  if (!clean) return '';

  let side = '';
  const parenSide = /\(\s*(left|right)\s*\)/i.exec(clean);
  if (parenSide) {
    side = parenSide[1].toLowerCase();
    clean = clean.replace(parenSide[0], ' ');
  } else {
    const leadingSide = /^(left|right)\s+/i.exec(clean);
    if (leadingSide) {
      side = leadingSide[1].toLowerCase();
      clean = clean.slice(leadingSide[0].length);
    }
  }

  clean = clean
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bthe\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return side ? `${side} ${clean}`.trim() : clean;
}

function candidateIds(raw: string, scheme?: OntologyScheme): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const normalized = normalizeOntologyCode(trimmed, scheme);
  const candidates = new Set<string>([normalized, trimmed]);

  const fma = FMA_RE.exec(normalized);
  if (fma) {
    candidates.add(`FMA${fma[1]}`);
    candidates.add(`FMA:${fma[1]}`);
  }

  const uberon = UBERON_RE.exec(normalized);
  if (uberon) {
    candidates.add(`UBERON:${uberon[1]}`);
    candidates.add(`UBERON_${uberon[1]}`);
  }

  if (!scheme && DIGITS_RE.test(trimmed)) {
    candidates.add(`FMA${trimmed}`);
    candidates.add(`FMA:${trimmed}`);
    candidates.add(`UBERON:${trimmed}`);
    candidates.add(`UBERON_${trimmed}`);
  }

  return [...candidates];
}

function matchByIds(atlas: Atlas, ids: string[]): OntologyMatch | undefined {
  if (!ids.length) return undefined;

  const exactSet = new Set(ids);
  const lowerSet = new Set(ids.map((c) => c.toLowerCase()));

  const concept =
    atlas.concepts.find((c) => exactSet.has(c.id)) ??
    atlas.concepts.find((c) => lowerSet.has(c.id.toLowerCase()));

  if (concept) {
    const partById = new Map<string, Part>();
    for (const part of atlas.parts) partById.set(part.id, part);
    const parts: Part[] = [];
    for (const elementId of concept.elements) {
      const part = partById.get(elementId);
      if (part) parts.push(part);
    }
    if (parts.length > 0) return { concept, parts };
  }

  let matchedParts = atlas.parts.filter((p) => exactSet.has(p.conceptId));
  if (!matchedParts.length) {
    matchedParts = atlas.parts.filter((p) => lowerSet.has(p.conceptId.toLowerCase()));
  }
  if (!matchedParts.length) return undefined;

  const first = matchedParts[0];
  return {
    concept: {
      id: first.conceptId,
      name: first.name,
      elements: matchedParts.map((p) => p.id),
    },
    parts: matchedParts,
  };
}

function matchByNormalizedName(atlas: Atlas, rawName: string): OntologyMatch | undefined {
  const target = normalizeAnatomyName(rawName);
  if (!target) return undefined;

  const concept = atlas.concepts.find((c) => normalizeAnatomyName(c.name) === target);
  if (concept) {
    const partById = new Map<string, Part>();
    for (const part of atlas.parts) partById.set(part.id, part);
    const parts: Part[] = [];
    for (const elementId of concept.elements) {
      const part = partById.get(elementId);
      if (part) parts.push(part);
    }
    if (parts.length > 0) return { concept, parts };
  }

  const matchedParts = atlas.parts.filter((p) => normalizeAnatomyName(p.name) === target);
  if (!matchedParts.length) return undefined;

  const first = matchedParts[0];
  return {
    concept: {
      id: first.conceptId,
      name: first.name,
      elements: matchedParts.map((p) => p.id),
    },
    parts: matchedParts,
  };
}

/**
 * Resolves an ontology code or concept ID against an atlas's concepts,
 * supporting direct matches, FMA-to-female HRA cross-mapping, and an optional
 * normalized-name fallback against a reference atlas (for example, male FMA
 * concepts resolved onto the female atlas).
 */
export function resolveOntology(
  atlas: Atlas,
  raw: string,
  scheme?: OntologyScheme,
  referenceAtlas?: Atlas,
): OntologyMatch | undefined {
  const candidates = candidateIds(raw, scheme);
  if (!candidates.length) return undefined;

  const direct = matchByIds(atlas, candidates);
  if (direct) return direct;

  const normalized = normalizeOntologyCode(raw, scheme);
  const mappedIds = FMA_TO_FEMALE_CONCEPTS[normalized];
  if (mappedIds?.length) {
    const mapped = matchByIds(atlas, [...mappedIds]);
    if (mapped) return mapped;
  }

  if (referenceAtlas && referenceAtlas !== atlas) {
    const refMatch = matchByIds(referenceAtlas, candidates);
    if (refMatch) {
      const byName = matchByNormalizedName(atlas, refMatch.concept.name);
      if (byName) return byName;
    }
  }

  return undefined;
}

/**
 * Returns source dataset and license metadata for a single atlas part,
 * matching the attribution rules in app/Details.tsx and public/ATTRIBUTION.md.
 */
export function partProvenance(atlas: Atlas, part: Part): PartProvenance {
  const { id, fittedSource } = part;

  if (id.startsWith('ZA:')) {
    return { source: 'Z-Anatomy', license: 'CC BY-SA 4.0', shareAlike: true };
  }
  if (id.startsWith('BP43:') || id.startsWith('GUIDE:bp43-') || id.startsWith('GUIDE:neck-')) {
    return { source: 'BodyParts3D', license: 'CC BY-SA 2.1 JP', shareAlike: true };
  }
  if (id.startsWith('GUIDE:')) {
    return { source: 'BodyParts3D', license: 'CC BY 4.0', shareAlike: false };
  }
  if (id.startsWith('BH:') || atlas.version.includes('BoneHub')) {
    return { source: 'BoneHub', license: 'CC BY 4.0', shareAlike: false };
  }
  if (id.startsWith('VHF')) {
    return { source: 'Visible Human Female (Andreassen et al.)', license: 'CC BY 4.0', shareAlike: false };
  }
  if (id.startsWith('FIT:')) {
    if (id.startsWith('FIT:fbp-') || fittedSource === 'BodyParts3D' || fittedSource?.startsWith('BodyParts3D')) {
      return { source: 'BodyParts3D', license: 'CC BY 4.0', shareAlike: false };
    }
    if (id.startsWith('FIT:peri-')) {
      return { source: 'Visible Human Female', license: 'CC BY 4.0', shareAlike: false };
    }
    if (id === 'FIT:diaphragm' || fittedSource === 'HRA') {
      return { source: 'HuBMAP HRA', license: 'CC BY 4.0', shareAlike: false };
    }
    if (fittedSource === 'CT') {
      return { source: 'TotalSegmentator CT', license: 'CC BY 4.0', shareAlike: false };
    }
    return atlas.sex === 'female'
      ? { source: 'HuBMAP HRA', license: 'CC BY 4.0', shareAlike: false }
      : { source: 'BodyParts3D', license: 'CC BY 4.0', shareAlike: false };
  }
  if (id.startsWith('HRA')) {
    return { source: 'HuBMAP HRA', license: 'CC BY 4.0', shareAlike: false };
  }
  if (id.startsWith('FJ')) {
    return { source: 'BodyParts3D', license: 'CC BY 4.0', shareAlike: false };
  }

  return atlas.sex === 'female'
    ? { source: 'HuBMAP HRA', license: 'CC BY 4.0', shareAlike: false }
    : { source: 'BodyParts3D', license: 'CC BY 4.0', shareAlike: false };
}
