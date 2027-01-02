import { useReferenceText } from './translations/useReferenceText';
import { useLanguage } from './translations/LanguageProvider';
import { landmarkCases } from './landmark-practice';
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import {
  Check,
  Code2,
  Pin,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Link2,
} from 'lucide-react';
import { familiar, groupDescription } from './common-names';
import { modelBoneNote } from './bone-notes';
import { checkSources, clinicalChecks, comparisonFor, isComparison, type Guide, guideNotes, isGuide } from './guides';
import { medicalCard, medicalNotesReady, subscribeMedicalNotes } from './medical-notes';
import {
  type Atlas,
  type Concept,
  type SceneState,
  systemName,
  edition,
  described,
  explanation,
  provenanceLabel,
  fitSummary,
  femaleRegistration,
  modelFitWarning,
} from './anatomy';
import { displayName, getRegions } from './discovery';
import { findNeighbors, neighborPartId } from './neighbors';
import { boneSource } from './osteology';
import { getHdStatus, subscribeHdStatus } from './scene';
import { visibleIds, type Region } from './studio';
import { buildEmbedSnippet } from './anki-export';
import { selectionKey } from './explorer-state';
import { buildInaccuracyUrl } from './report-issue';

import type { Practical } from './practicals';
import { plainSummary } from './plain-summaries';
import { loadAgain } from './load-again';
const Pathways = lazy(() => loadAgain(() => import('./Pathways').then(m => ({ default: m.Pathways }))));
const RelatedStudy = lazy(() => loadAgain(() => import('./RelatedStudy')));
const SparcView = lazy(() => loadAgain(() => import('./SparcView').then(m => ({ default: m.SparcView }))));
const SanView = lazy(() => loadAgain(() => import('./SanView').then(m => ({ default: m.SanView }))));

const GENERIC_PARENT_CONCEPT =
  /^(body|human body|organ|organ system|organ component|organ part|anatomical|subdivision of|segment of|set of|zone of|portion of|tree organ|vascular tree|arterial tree|venous tree|systemic|blood vasculature|vasculature|cardiovascular|musculoskeletal|skeletal system|muscular system|nervous system|respiratory system|digestive system|urinary system|reproductive system|endocrine system|lymphatic system|integumentary system|connective tissue|wall of|cavity of|trunk of|branch of|tributary of)/i;

function stripSideLabel(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s*\((?:left|right)\)\s*$/g, '')
    .replace(/^(?:left|right)\s+/g, '')
    .trim();
}

function illustratedTopicMatch(guide: Guide, concept: Concept) {
  return concept.elements.some(id => guide.target.elements.includes(id));
}

function lookupCard(name: string) {
  return medicalCard(name) ?? medicalCard(displayName(name));
}

// The panel remounts for each structure. Remember which sections the reader opens
// or closes, so that comparing the same fact across structures takes one click each.
const sectionChoices = new Map<string, boolean>();

function Section({ id, title, open: initial = false, className = '', children }: {
  id: string;
  title: ReactNode;
  open?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(() => sectionChoices.get(id) ?? initial);
  return (
    <details className={'inspector-section ' + className} open={open} onToggle={(event) => {
      const next = event.currentTarget.open;
      if (event.target !== event.currentTarget || next === open) return;
      sectionChoices.set(id, next);
      setOpen(next);
    }}>
      <summary>{title} <ChevronDown aria-hidden="true" /></summary>
      <div className="inspector-body">{children}</div>
    </details>
  );
}

export function Details({
  labelControl,
  atlas,
  concept,
  scene,
  geometryReady,
  onShowPath,
  onRestorePath,
  practicing,
  onPractice,
  guide,
  thoraxTopic,
  returnToThorax,
  copyLink,
  copyAnki,
  shareUrl,
  openLab,
  openQuiz,
  changeContext,
  compareSource,
  onSelect,
  onReturnGroup,
  onHoverPreview,
  more,
  moreButton,
  setMore,
  closeTools,
  onTools,
}: {
  atlas: Atlas;
  concept: Concept;
  scene: SceneState;
  labelControl?: { active: boolean; toggle: () => void };
  geometryReady: boolean;
  onShowPath?: (ids: string[], highlight: string[]) => void;
  onRestorePath: () => void;
  practicing: boolean;
  onPractice: (ids: string[], answer?: string) => void;
  guide?: Guide;
  thoraxTopic?: Guide;
  returnToThorax?: () => void;
  compareSource: (guide: Guide) => void;
  openQuiz: (lesson: Practical) => void;
  openLab: (lesson: Practical, step: number) => void;
  copyLink?: () => void;
  copyAnki?: (tsv: string) => void;
  shareUrl?: string;
  changeContext?: () => void;
  onSelect: (id: string) => void;
  onReturnGroup?: (group: Concept) => void;
  onHoverPreview?: (ids: string[] | null) => void;
  more: boolean;
  moreButton: React.RefObject<HTMLDivElement | null>;
  setMore: (open: boolean) => void;
  closeTools: () => void;
  onTools: (node: HTMLDivElement | null) => void;
}) {
  const { t, label: ui, anatomy, summaries, locale } = useLanguage();
  const refText = useReferenceText();
  const [selfTest, setSelfTest] = useState(() => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem('anatomy-studio:self-test') === '1';
    } catch {
      return false;
    }
  });
  const [revealedFacts, setRevealedFacts] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);
  const embedTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    setRevealedFacts(false);
    setEmbedCopied(false);
    window.clearTimeout(embedTimer.current);
  }, [concept]);
  useEffect(() => () => window.clearTimeout(embedTimer.current), []);
  const toggleSelfTest = () => {
    const next = !selfTest;
    setSelfTest(next);
    setRevealedFacts(false);
    try {
      localStorage.setItem('anatomy-studio:self-test', next ? '1' : '0');
    } catch {
      // Self-test remains usable when storage is disabled.
    }
  };
  const heading = useRef<HTMLHeadingElement>(null);
  const pendingSelection = useRef<string | null>(null);
  const memberParent = useRef<{ group: Concept; memberId: string; atlas: Atlas } | null>(null);
  useLayoutEffect(() => {
    if (!onReturnGroup || memberParent.current?.atlas !== atlas) memberParent.current = null;
  }, [onReturnGroup, atlas]);
  useLayoutEffect(() => {
    if (memberParent.current &&
      (concept.elements.length !== 1 || concept.elements[0] !== memberParent.current.memberId)) {
      memberParent.current = null;
    }
    if (pendingSelection.current
      ? concept.elements.includes(pendingSelection.current)
      : document.activeElement === document.body) {
      heading.current?.focus({ preventScroll: true });
    }
    pendingSelection.current = null;
  }, [concept]);
  useEffect(() => {
    return () => {
      onHoverPreview?.(null);
    };
  }, [concept, onHoverPreview]);
  const selectRelated = (id: string, fromGroup = false) => {
    memberParent.current = fromGroup && onReturnGroup && concept.elements.length > 1 &&
      concept.elements.every((partId) => visiblePartIds.has(partId))
      ? { group: concept, memberId: id, atlas }
      : null;
    if (concept.elements.length !== 1 || concept.elements[0] !== id) pendingSelection.current = id;
    onSelect(id);
  };
  const partLookup = useMemo(() => new Map(atlas.parts.map((p) => [p.id, p])), [atlas]);
  const parts = useMemo(
    () => concept.elements.map((id) => partLookup.get(id)!).filter(Boolean),
    [concept, partLookup],
  );
  const visiblePartIds = useMemo(
    () => new Set(visibleIds(atlas, scene).filter(id => !isGuide(id))),
    [atlas, scene.visible, scene.selected, scene.isolate, scene.hidden, scene.only],
  );
  const neighbors = useMemo(
    () => concept.elements.some(isGuide) ? [] : findNeighbors(atlas, concept, visiblePartIds, 6),
    [atlas, concept, visiblePartIds, geometryReady],
  );
  const hd = useSyncExternalStore(subscribeHdStatus, getHdStatus, getHdStatus);
  const notesReady = useSyncExternalStore(subscribeMedicalNotes, medicalNotesReady, medicalNotesReady);
  const regions = useMemo(
    () => getRegions(atlas).slice().sort((a, b) => a.elements.length - b.elements.length),
    [atlas],
  );
  const first = parts[0];
  const inspectorLookup = useMemo(() => {
    if (!first) {
      return {
        card: undefined,
        cardParent: undefined as Concept | undefined,
        descParent: undefined as Concept | undefined,
        parentGroup: undefined as Concept | undefined,
        region: undefined as Region | undefined,
      };
    }
    const gText = groupDescription(concept.id);
    if (gText) {
      return {
        card: undefined,
        cardParent: undefined as Concept | undefined,
        descParent: undefined as Concept | undefined,
        parentGroup: undefined as Concept | undefined,
        region: undefined as Region | undefined,
      };
    }

    // 1. Direct match on concept name, normalized display name, single-part name, or exact-element alias.
    let directCard = lookupCard(concept.name);
    if (!directCard && concept.elements.length === 1) {
      directCard = lookupCard(first.name);
    }
    if (!directCard) {
      const alias = atlas.concepts.find(
        (c) =>
          c.id !== concept.id &&
          c.elements.length === concept.elements.length &&
          c.elements.includes(first.id) &&
          concept.elements.every((el) => c.elements.includes(el)) &&
          Boolean(lookupCard(c.name)),
      );
      if (alias) directCard = lookupCard(alias.name);
    }
    if (directCard) {
      return {
        card: directCard,
        cardParent: undefined as Concept | undefined,
        descParent: undefined as Concept | undefined,
        parentGroup: undefined as Concept | undefined,
        region: undefined as Region | undefined,
      };
    }

    // 2. Preserve structure-specific explanations rather than overriding them with a broader parent card.
    const hasOwnDescription =
      described(concept.name) || (concept.elements.length === 1 && described(first.name));
    const region = regions.find((r) => concept.elements.every((el) => r.elements.includes(el)));
    if (hasOwnDescription) {
      return {
        card: undefined,
        cardParent: undefined as Concept | undefined,
        descParent: undefined as Concept | undefined,
        parentGroup: undefined as Concept | undefined,
        region,
      };
    }

    // 3. Find smallest meaningful enclosing anatomical parent concept in atlas.concepts.
    const baseName = stripSideLabel(displayName(concept.name));
    const enclosing = atlas.concepts
      .filter(
        (c) =>
          c.id !== concept.id &&
          c.elements.length > concept.elements.length &&
          c.elements.length <= 120 &&
          c.elements.includes(first.id) &&
          concept.elements.every((el) => c.elements.includes(el)) &&
          !GENERIC_PARENT_CONCEPT.test(c.name) &&
          stripSideLabel(displayName(c.name)) !== baseName,
      )
      .sort((a, b) => a.elements.length - b.elements.length);

    const cardParent = enclosing.find((c) => Boolean(lookupCard(c.name)));
    if (cardParent) {
      return {
        card: lookupCard(cardParent.name),
        cardParent,
        descParent: undefined as Concept | undefined,
        parentGroup: cardParent,
        region,
      };
    }

    const descParent = enclosing.find((c) => described(c.name));
    return {
      card: undefined,
      cardParent: undefined as Concept | undefined,
      descParent,
      parentGroup: descParent ?? enclosing[0],
      region,
    };
  }, [atlas.concepts, concept, first, regions, notesReady]);
  if (!first) return null;
  const hdActive =
    scene.isolate && hd.active && parts.some((p) => hd.partIds.includes(p.id));
  const isBoneHub = atlas.version === boneSource.dataset;
  const source = isBoneHub ? boneSource : edition(atlas.sex ?? 'male');
  const ids = parts.map((p) => p.id);
  const prov = provenanceLabel(atlas.sex, ids, isBoneHub);
  const registration = !isBoneHub && atlas.sex === 'female' ? femaleRegistration(parts) : undefined;
  const fitNote = registration?.detail ?? modelFitWarning(atlas.sex, ids)?.detail;
  const syss = new Set(parts.map((m) => m.system));
  const id = first.system;
  const sources = new Set(
    parts.map((p) => {
      if (p.id.startsWith('BP43:') || isComparison(p.id)) return 'BodyParts3D 4.3 · CC BY-SA 2.1 JP';
      if (p.id.startsWith('GUIDE:recurrent-laryngeal-')) return 'SPARC M000 · fitted teaching route';
      if (p.id.startsWith('GUIDE:neck-')) return 'Mirrored left nerve · BodyParts3D 4.3';
      if (isGuide(p.id)) return 'Illustration · BodyParts3D landmarks';
      if (isBoneHub) return boneSource.dataset;
      if (p.id === 'HRAF0456' || p.id === 'HRAF0457' || p.id.startsWith('BH:SKULL_'))
        return 'Human Reference Atlas mouth and BoneHub CT';
      if (p.fittedSource?.startsWith('BoneHub VHF · mirrored left')) return p.fittedSource;
      if (p.id.startsWith('BH:COSTAL_')) return 'Female rib and sternum landmarks · BoneHub + HRA';
      if (p.id.startsWith('FIT:peri-')) return 'Visible Human Female photographs · NLM';
      if (/^FIT:f[bp][pv]-/.test(p.id)) return 'BodyParts3D · Male';
      if (p.id === 'FIT:diaphragm') return 'Female organ boundaries · HRA + CT Lite';
      if (p.id === 'FIT:fibrous-pericardium') return 'Derived heart envelope · BodyParts3D';
      if (p.fittedSource === 'Thoracic reconstruction') return 'BodyParts3D landmark fit';
      if (p.fittedSource === 'CT') return 'TotalSegmentator CT';
      if (p.id.startsWith('BH:')) return 'BoneHub · Visible Human Female';
      if (p.id.startsWith('ZA:')) return 'Z-Anatomy · CC BY-SA 4.0';
      if (p.id.startsWith('VHF')) return 'Andreassen et al. · Female lower limb';
      if (p.id.startsWith('FIT:visceral-pleura')) return 'Derived shell · HuBMAP male lung';
      if (p.fittedSource === 'HRA') return 'HuBMAP · Visible Human Male';
      if (p.fittedSource === 'BodyParts3D') return 'BodyParts3D · Male';
      return source.dataset;
    }),
  );
  const actual = [...sources].map(s => ui(s)).join(' + ');
  const alternative = guide && comparisonFor(guide);
  const comparison = guide && isComparison(guide.target.id);
  const activeTopic = thoraxTopic ?? guide;
  const practice = activeTopic && illustratedTopicMatch(activeTopic, concept) ? landmarkCases[activeTopic.id] : undefined;
  const check = activeTopic && concept.elements.some(id => activeTopic.target.elements.includes(id)) && clinicalChecks[activeTopic.id];
  const illustrated = parts.filter(p=>isGuide(p.id));
  const notes = [...new Map(illustrated.map(p=>[guideNotes[p.id].summary,guideNotes[p.id]])).values()];
  const readings = [...new Map(notes.map(n=>[n.url,n])).values()];
  const derived = parts.find(
    (p) =>
      p.id.startsWith('BH:COSTAL_') ||
      p.fittedSource === 'Thoracic reconstruction' ||
      p.id === 'FIT:diaphragm' ||
      p.id === 'FIT:fibrous-pericardium' ||
      p.id.startsWith('FIT:visceral-pleura'),
  );
  const explanationOfFit =
    first.fittedSource === 'Thoracic reconstruction'
      ? 'Estimated from adjacent anatomy. The shape and dimensions were not segmented from this specimen.'
      : first.id.startsWith('ZA:nerve-digital-')
      ? 'Right median nerve branches grouped by digit. Some paths were shifted slightly to fit the hand. Branch junctions are approximate.'
      : first.id.startsWith('BP43:FJ')
      ? t('Aligned to the male atlas using shared skeletal landmarks. Source ID {id}. Adjacent nerves from other references may overlap or end separately.', { id: first.id.slice(5) })
      : derived?.id === 'FIT:diaphragm'
      ? 'Estimated dome from adjacent female organs. The openings are approximate. Individual attachments, crura and the central tendon are not modeled.'
      : derived?.id.startsWith('BH:COSTAL_')
        ? 'Reconstructed arches follow female rib and sternum landmarks. The cartilage was not directly segmented.'
        : derived
          ? 'Estimated from the adjacent organ surface. The shell thickness is illustrative.'
          : undefined;
  const note = modelBoneNote(atlas, concept.name);
  const groupText = groupDescription(concept.id);
  const english = displayName(concept.name);
  const translated = anatomy(english) ?? (locale !== 'en' && ui(english) !== english ? ui(english) : undefined);
  const nameOf = (name: string) => anatomy(displayName(name)) ?? ui(displayName(name));
  const common = familiar(concept.name, concept.id).label;
  const { cardParent, descParent, parentGroup, region } = inspectorLookup;
  const card = note.variant ? undefined : inspectorLookup.card;
  // This comparison needs both muscles in the active catalog.
  const explore = card?.explore && (card !== medicalCard('splenius capitis') ||
    atlas.parts.some(p => /\bsemispinalis capitis$/i.test(p.name))) ? card.explore : undefined;
  const returnGroup = onReturnGroup && memberParent.current?.atlas === atlas && concept.elements.length === 1 &&
    concept.elements[0] === memberParent.current.memberId ? memberParent.current.group : null;
  const ownDescribed =
    described(concept.name) || (concept.elements.length === 1 && described(first.name));
  const ownDescription = described(concept.name)
    ? explanation(concept.name, id, atlas.sex)
    : concept.elements.length === 1 && described(first.name)
      ? explanation(first.name, id, atlas.sex)
      : '';
  const fallbackContextLabel =
    parentGroup && region
      ? t('Part of {name}', { name: nameOf(parentGroup.name) }) + ' · ' + ui(region.title)
      : parentGroup
        ? t('Part of {name}', { name: nameOf(parentGroup.name) })
        : region
          ? `${ui(region.title)} · ${ui(systemName(id))}`
          : t('{name} overview', { name: ui(systemName(id)) });
  const description =
    groupText ??
    note.text ??
    (ownDescribed
      ? ownDescription
      : descParent
        ? explanation(descParent.name, id, atlas.sex)
        : !parentGroup && !region && syss.size === 1
          ? explanation(concept.name, id, atlas.sex)
          : '');
  const sharedSurface = parts.length === 1 && !illustrated.length && displayName(first.name).toLowerCase() !== english.toLowerCase()
    ? nameOf(first.name) : undefined;
  const sourceNotice = illustrated.length
    ? comparison ? t('Source comparison · Overlaps') : t('Teaching diagram · Not to scale')
    : fitSummary(atlas.sex, parts, isBoneHub) ?? (sharedSurface && t('Shared surface · {name}', { name: sharedSurface }));
  const limitation = illustrated.length
    ? comparison
      ? 'BodyParts3D 4.3 geometry overlaps vessels and the airway. Do not use for measurements.'
      : 'Positions and paths are illustrative and may overlap nearby structures. Do not use for measurements.'
    : sourceNotice ? fitNote ?? explanationOfFit : undefined;
  const mixed = /^Mixed \((.*)\)$/.exec(prov.label);
  const provenance = mixed
    ? t('Mixed ({tiers})', { tiers: mixed[1].split(', ').map(s => ui(s)).join(', ') })
    : locale !== 'en' && prov.label === 'Registered' ? t('Fitted to the model')
      : locale !== 'en' && prov.label === 'Approximate' ? t('Approximate shape')
        : ui(prov.label);
  const sourceDetails = (
    <details className="structure-source">
      <summary>{sourceNotice ? ui(sourceNotice) : (sources.size === 1 ? t('Source: {name}', { name: actual }) : t('{n} sources', { n: sources.size }))} <ChevronDown aria-hidden="true" /></summary>
      {sharedSurface && <div>{t('In this model, “{selected}” and “{part}” use the same 3D surface.', {
        selected: translated ?? english, part: sharedSurface,
      })}</div>}
      {limitation && <div>{typeof limitation === 'string' ? ui(limitation) : limitation}</div>}
      <dl className="meta-grid">
        <dt>{t('Atlas reference')}</dt>
        <dd dir="ltr">
          {groupText ? t('Muscle group') : concept.id.startsWith('MUSCLE:') ? t('Combined heads') : concept.id}
        </dd>
        <dt>{t('Source')}</dt>
        <dd>{actual}</dd>
        <dt>{t('Provenance')}</dt>
        <dd>
          {provenance}
          {hdActive && (
            <span
              className="hd-tag"
              title={t('High-detail isolated mesh ({hd} triangles vs {base} whole-body)', { hd: hd.hdTris, base: hd.baseTris })}
            >
              HD
            </span>
          )}
          <small>{registration && prov.label === 'Native' ? t('Human Reference Atlas geometry with the adaptations described above.') : ui(prov.detail)}</small>
          {parts.length === 1 && first.sourceMeshId && <small>{t('Original mesh {id}', { id: first.sourceMeshId })}</small>}
        </dd>
      </dl>
      <div className="source-links">
        <a className="ref-link" href="./ATTRIBUTION.md" rel="noopener noreferrer" target="_blank">
          {t('Sources and licenses')}
        </a>
      </div>
    </details>
  );
  const reportUrl = buildInaccuracyUrl({
    kind: 'structure', locale, atlas, concept, isolated: !!scene.isolate, thorax: !!thoraxTopic,
  });
  // The same source field describes muscle attachments and organ relationships.
  const useRelations = locale !== 'en' && first.system !== 'muscular' && first.system !== 'donor-muscle';
  const copyCard = () => {
    const clean = (s: string) => s.replace(/\t+/g, ' ').replace(/\r?\n+/g, '<br>');
    const front = clean(translated ? `${translated} (${english})` : `${english}${common ? ` (${common})` : ''}`);
    const backParts: string[] = [];
    if (card) {
      backParts.push(refText(note.text ?? card.summary));
      if (card.function) backParts.push(`<b>${t('Function:')}</b> ${refText(card.function)}`);
      if (card.attachments) backParts.push(`<b>${t(useRelations ? 'Relations:' : 'Attachments:')}</b> ${refText(card.attachments)}`);
      if (card.innervation) backParts.push(`<b>${t('Innervation:')}</b> ${refText(card.innervation)}`);
      if (card.bloodSupply) backParts.push(`<b>${t('Vascular:')}</b> ${refText(card.bloodSupply)}`);
    } else if (description) {
      backParts.push(refText(description));
    } else {
      backParts.push(fallbackContextLabel);
    }
    const back = clean(backParts.join('<br>'));
    const link = shareUrl ?? (typeof location !== 'undefined' ? location.href : '');
    copyAnki?.(`${front}\t${back}\t${clean(link)}`);
  };
  const copyEmbed = async (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const snippet = buildEmbedSnippet({
      sex: atlas.sex ?? 'male',
      conceptId: concept.id,
      structureId: selectionKey(atlas, concept) ?? first.id,
      isolate: !!scene.isolate,
      lang: locale,
      title: translated ?? english,
    });
    try {
      await navigator.clipboard.writeText(snippet);
      setEmbedCopied(true);
      window.clearTimeout(embedTimer.current);
      embedTimer.current = window.setTimeout(() => setEmbedCopied(false), 1800);
    } catch {
      // Clipboard access can be blocked in restricted contexts.
    }
  };
  const reference = card && !illustrated.length
    ? ([['Attachments', card.attachments], ['Nerve supply', card.innervation], ['Blood supply', card.bloodSupply]] as const)
        .filter(([, text]) => text)
    : [];
  const testable = !!card && !illustrated.length && !!(card.function || reference.length);
  const concealed = testable && selfTest && !revealedFacts;
  // Name only what this card holds.
  const referenceTitle = reference.length > 2 ? 'Attachments and supply'
    : reference.map(([label], i) => (i ? label.toLowerCase() : label)).join(' and ').replace('Nerve supply and blood', 'Nerve and blood');
  const plain = illustrated.length ? undefined : plainSummary(concept.name, summaries) ?? (parts.length === 1 ? plainSummary(first.name, summaries) : undefined);
  // Attachments are the main fact for a muscle. For other structures they can wait.
  const muscle = first.system === 'muscular' || first.system === 'donor-muscle';
  return (
    <>
      <div ref={onTools} className="detail-tools-anchor">
        {more && (
          <div className="detail-tools" id="detail-tools" role="group" aria-label={t('More tools')}
            onClick={(event) => { if (event.target !== event.currentTarget) closeTools(); }}
            onBlur={(event) => {
              const next = event.relatedTarget;
              if (next && !event.currentTarget.contains(next) && !moreButton.current?.contains(next)) setMore(false);
            }}>
            {labelControl && (
              <button type="button" data-active={labelControl.active} onClick={labelControl.toggle}>
                <Pin aria-hidden="true" /> {labelControl.active ? t('Unpin label') : t('Pin label')}
              </button>
            )}
            {testable && (
              <button type="button" data-active={selfTest} onClick={toggleSelfTest}>
                {selfTest ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />} {selfTest ? t('Turn off self-test') : t('Self-test')}
              </button>
            )}
            {copyLink && <button type="button" onClick={copyLink}><Link2 aria-hidden="true" /> {t('Copy link')}</button>}
            {copyLink && (
              <button type="button" onClick={copyEmbed}>
                {embedCopied ? <Check aria-hidden="true" /> : <Code2 aria-hidden="true" />} {embedCopied ? t('Copied') : t('Copy embed')}
              </button>
            )}
            {copyAnki && (
              <button type="button" title={t('Copy as tab-separated text')} onClick={copyCard}><Copy aria-hidden="true" /> {t('Copy Anki card')}</button>
            )}
            <a href={reportUrl} rel="noopener noreferrer" target="_blank" title={t('Opens GitHub')}>
              <Flag aria-hidden="true" /> {t('Report a problem')}
            </a>
          </div>
        )}
      </div>
      <div key={concept.id} className="reader-scroll">
        <div className="structure-heading">
          <h2 ref={heading} tabIndex={-1} lang={translated ? undefined : 'en'}>{translated ?? english}</h2>
        </div>
        {translated && translated !== english && <div className="common-name" lang="en">{english}</div>}
        {returnGroup ? (
          <button type="button" className="common-name parent-return"
            aria-label={t('Return to {name}', { name: nameOf(returnGroup.name) })}
            onClick={() => {
              pendingSelection.current = returnGroup.elements[0];
              memberParent.current = null;
              onReturnGroup?.(returnGroup);
            }}>
            <ChevronLeft aria-hidden="true" /> {nameOf(returnGroup.name)}
          </button>
        ) : common && locale === 'en' && <div className="common-name" lang="en">{common}</div>}
        {plain && !note.text && <p className="plain-summary">{plain}</p>}
        {thoraxTopic && <button className="outline guide-context" onClick={()=>compareSource(thoraxTopic)}>
          {t('Open focused teaching diagram')}
        </button>}
        {guide && (
          <>
            <details className="members">
              <summary>{t('Inspect diagram and landmarks')} <ChevronDown /></summary>
              {guide.elements.map(id => {
                const part = partLookup.get(id);
                return part && (
                  <button key={id} onClick={() => selectRelated(id)} aria-pressed={concept.elements.includes(id)}>
                    {isGuide(id) && !isComparison(id) ? t('Diagram') + ' · ' : ''}{nameOf(part.name)}
                    <ChevronRight />
                  </button>
                );
              })}
            </details>
            {returnToThorax && (
              <button className="outline guide-context" onClick={returnToThorax}>{t('Inspect in thorax')}</button>
            )}
            {alternative && <button className="outline guide-context" onClick={() => compareSource(alternative)}>
              {comparison ? t('Return to teaching diagram') : t('Compare BodyParts3D 4.3')}
            </button>}
            <button className="outline guide-context" onClick={changeContext}>
              {scene.only ? t('Show in body') : t('Show nearby landmarks')}
            </button>
          </>
        )}
        {!!illustrated.length && sourceNotice && sourceDetails}
        {illustrated.length ? (
          <>
            {(illustrated.some(p => p.id.startsWith("GUIDE:recurrent-laryngeal-")) || activeTopic?.id === "guide-cardiac-plexus") && (
              <Suspense fallback={null}>
                <SparcView key={concept.elements.join(',')} right={illustrated.length === 1 && illustrated[0].id.endsWith('-r')} cardiac={activeTopic?.id === "guide-cardiac-plexus"} />
              </Suspense>
            )}
            {illustrated.some(p => p.id === "GUIDE:sinoatrial-node") && (
              <Suspense fallback={null}><SanView /></Suspense>
            )}
            {practice?.options.every(id => partLookup.has(id)) && (
              <section className="landmark-practice" aria-label={t('Landmark practice')}>
                <strong>{t('Find the landmarks')}</strong>
                <p>{refText(practice.limit)}</p>
                {practicing ? <>
                  <p>{refText(practice.question)}</p>
                  <small>{t('Select a structure on the model or in the list below. This practice is ungraded.')}</small>
                  {practice.options.map(id => (
                    <button type="button" key={id} aria-pressed={scene.selected.includes(id)}
                      onClick={() => onPractice(practice.options,id)}>
                      {nameOf(partLookup.get(id)!.name)}
                    </button>
                  ))}
                  <div aria-live="polite">
                    {scene.selected.length > 0 && <p>{scene.selected.includes(practice.answer)
                      ? t('Correct. {text}', { text: refText(practice.explanation) })
                      : t('You selected {name}. Try another landmark.', { name: nameOf(partLookup.get(scene.selected[0])!.name) })}</p>}
                  </div>
                  <button type="button" onClick={onRestorePath}>{t('Return to diagram')}</button>
                  <a className="ref-link" href={practice.source} target="_blank" rel="noopener noreferrer">{t('Anatomy reference')}</a>
                </> : <button type="button" onClick={() => onPractice(practice.options)}>{t('Practice without markers')}</button>}
              </section>
            )}
            {check && !practicing && (
              <details className="members" key={activeTopic?.id}>
                <summary>{refText(check[0])}</summary>
                <p>{refText(check[1])}</p>
                {activeTopic && checkSources[activeTopic.id] && (
                  <a className="ref-link" target="_blank" rel="noopener noreferrer" href={checkSources[activeTopic.id]}>
                    {t('Anatomy reference')}
                  </a>
                )}
              </details>
            )}
            {notes.map(n=><p key={n.summary}>{refText(n.summary)}</p>)}
            {readings.map(n=><a className="ref-link" target="_blank" rel="noopener noreferrer" key={n.url} title={locale !== 'en' ? n.source : undefined} href={n.url}>{ui(n.source)}</a>)}
          </>
        ) : card ? (
          <>
            {cardParent && (
              <span className="category">
                {region
                  ? t('Part of {name}', { name: nameOf(cardParent.name) }) + ' · ' + ui(region.title)
                  : t('Part of {name}', { name: nameOf(cardParent.name) })}
              </span>
            )}
            {concealed ? (
              <div className="self-test-panel">
                <button type="button" className="self-test-reveal" onClick={() => setRevealedFacts(true)}>
                  <Eye aria-hidden="true" />
                  <span>{t('Reveal details')}</span>
                </button>
                <button type="button" className="text-action" onClick={toggleSelfTest}>{t('Turn off self-test')}</button>
              </div>
            ) : card.function && (
              <dl className="inspector-function">
                <dt>{t('What it does')}</dt>
                <dd>{refText(card.function)}</dd>
              </dl>
            )}
            {card.function && !concealed
              ? <dl className="inspector-function"><dt>{t('Description')}</dt><dd className="medical-summary">{refText(note.text ?? card.summary)}</dd></dl>
              : <p className="medical-summary">{refText(note.text ?? card.summary)}</p>}
          </>
        ) : (
          <>
            {(description || parentGroup || region) && !groupText && !note.text && !ownDescribed && (
              <span className="category">{fallbackContextLabel}</span>
            )}
            {description && <p>{refText(description)}</p>}
          </>
        )}
        {note.variant && inspectorLookup.card && (
          <Section id="usual-lumbar" title={t('Anatomy with five lumbar vertebrae')}>
            <p>{refText(inspectorLookup.card.summary)}</p>
            {inspectorLookup.card.function && <p>{refText(inspectorLookup.card.function)}</p>}
            {inspectorLookup.card.attachments && <p>{refText(inspectorLookup.card.attachments)}</p>}
            {inspectorLookup.card.clinical && <p>{refText(inspectorLookup.card.clinical)}</p>}
          </Section>
        )}
        {!illustrated.length && sourceNotice && sourceDetails}
        {reference.length > 0 && !concealed && (
          <Section id={muscle ? 'muscle-reference' : 'reference'} title={ui(useRelations ? referenceTitle.replace('Attachments', 'Relations') : referenceTitle)} open={muscle}>
            <dl className="medical-facts">
              {reference.map(([label, text]) => (
                <div className="medical-fact" key={label}>
                  {reference.length > 1 && <dt>{useRelations && label === 'Attachments' ? t('Relations') : ui(label)}</dt>}
                  <dd>{text && refText(text)}</dd>
                </div>
              ))}
            </dl>
          </Section>
        )}
        {parts.length > 1 && !(guide && illustrated.length) && (
          <Section id={groupText ? 'group-members' : 'members'} className="members" title={t('Included structures ({n})', { n: parts.length })} open={!!groupText}>
            {parts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onHoverPreview?.(null);
                  selectRelated(p.id, true);
                }}
                onMouseEnter={() => onHoverPreview?.([p.id])}
                onMouseLeave={() => onHoverPreview?.(null)}
                onFocus={() => onHoverPreview?.([p.id])}
                onBlur={() => onHoverPreview?.(null)}
              >
                {nameOf(p.name)}
                <ChevronRight aria-hidden="true" />
              </button>
            ))}
          </Section>
        )}
        {!illustrated.length && neighbors.length > 0 && (
          <Section id="neighbors" className="members" title={t('Nearby structures')} open={!reference.length && !groupText && !card}>
            <small className="neighbor-note">{neighbors.some(n => n.sampled)
              ? t('Estimated from sampled surfaces and bounds before moving or slicing. Proximity does not establish contact.')
              : t('Estimated from model bounds before moving or slicing. Overlap does not establish contact.')}</small>
            {neighbors.map((n) => {
              const targetId = neighborPartId(atlas, n, visiblePartIds);
              return (
                <button
                  key={`${n.direction}-${n.concept.id}-${n.concept.name}`}
                  type="button"
                  onClick={() => {
                    onHoverPreview?.(null);
                    if (targetId) selectRelated(targetId);
                  }}
                  onMouseEnter={() => onHoverPreview?.(n.concept.elements)}
                  onMouseLeave={() => onHoverPreview?.(null)}
                  onFocus={() => onHoverPreview?.(n.concept.elements)}
                  onBlur={() => onHoverPreview?.(null)}
                  className="neighbor-item"
                >
                  <span className="neighbor-relation">{ui(n.relation ?? n.direction)}</span>
                  <span className="neighbor-name">{nameOf(n.concept.name)}</span>
                  <ChevronRight aria-hidden="true" />
                </button>
              );
            })}
          </Section>
        )}
        {onShowPath && !illustrated.length && !isBoneHub && (
          <Suspense fallback={null}>
            <Pathways key={concept.id} atlas={atlas} concept={concept} onShow={onShowPath} onRestore={onRestorePath} />
          </Suspense>
        )}
        {!illustrated.length && explore && (
          <Section id="explore" title={t('Try in 3D')}><p>{refText(explore)}</p></Section>
        )}
        {!illustrated.length && card?.clinical && (
          <Section id="clinical" title={t('Clinical notes')}><p>{refText(card.clinical)}</p></Section>
        )}
        {!isBoneHub && !illustrated.length && !concept.id.startsWith('SYS:') && atlas.sex && (
          <Section id="labs" className="lab-section" title={t('Study in a lab')}>
            <Suspense fallback={null}>
              <RelatedStudy sex={atlas.sex} ids={concept.elements} open={openLab} quiz={openQuiz} />
            </Suspense>
          </Section>
        )}
        {!illustrated.length && card?.reading && (
          <a className="ref-link" href={card.reading.url} title={locale !== 'en' ? card.reading.title : undefined} target="_blank" rel="noopener noreferrer">
            {card.reading.url.startsWith('https://openstax.org/') ? 'OpenStax · ' : ''}{ui(card.reading.title)}
          </a>
        )}
        {note.url && (
          <a className="ref-link" href={note.url} rel="noopener noreferrer" target="_blank">
            {note.url.includes('openstax') ? 'OpenStax' : t('Specimen notes')}
          </a>
        )}
        {!sourceNotice && sourceDetails}
      </div>
    </>
  );
}

export default Details;
