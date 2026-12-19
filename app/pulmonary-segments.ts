// Both HRA references split the left apicoposterior and anteromedial basal
// regions. Keep those meshes separate, but make the combined terms searchable.
// Numbering: Terminologia Anatomica 2, respiratory system (see course map).
const segments = new Map<string, number>([
  ['apical', 1],
  ['posterior', 2],
  ['anterior', 3],
  ['lateral', 4],
  ['medial', 5],
  ['lingula superior', 4],
  ['lingula inferior', 5],
  ['superior', 6],
  ['medial basal', 7],
  ['anterior basal', 8],
  ['lateral basal', 9],
  ['posterior basal', 10],
]);

// Some source concept names omit the side or use the adjective first.
const sourceLabels = new Map([
  // The left posterior segment has distinct airway and vascular groups.
  ['FMA68225', 'left posterior bronchopulmonary segment'],
  ['FMA7360', 'right medial bronchopulmonary segment'],
  ['FMA7361', 'right lateral bronchopulmonary segment'],
  ['FMA7374', 'left lingula superior bronchopulmonary segment'],
  ['FMA7375', 'left lingula inferior bronchopulmonary segment'],
]);

export function pulmonarySegment(name: string, id = '') {
  name = sourceLabels.get(id) ?? name;
  const match = /^(?:(left|right) )?(.+) bronchopulmonary segment$/.exec(name.toLowerCase().trim());
  if (!match) return;
  const part = match[2];
  const number = segments.get(part);
  if (!number) return;
  const lingular = part.startsWith('lingula ');
  const side = match[1] ?? (lingular ? 'left' : undefined);
  if (!side || (lingular && side !== 'left')) return;
  const lobe = number >= 6 ? 'lower' : number >= 4 && !lingular ? 'middle' : 'upper';
  if (lobe === 'middle' && side !== 'right') return;
  const descriptor = lingular ? part.slice('lingula '.length) + ' lingular' : part;
  const code = 'S' + number;
  const location = side + ' ' + lobe + ' lobe';
  const aliases = [
    side[0] + code,
    side + ' ' + code,
    location + ' ' + code,
    location + ' ' + descriptor + ' segment',
    descriptor + ' segment of ' + location,
    side + ' ' + descriptor + ' segment of ' + lobe + ' lobe',
  ];
  if (side === 'left' && (number === 1 || number === 2))
    aliases.push('LS1+2', 'left S1+2', 'left apicoposterior segment', 'apicoposterior segment');
  if (side === 'left' && (number === 7 || number === 8))
    aliases.push('LS7+8', 'left S7+8', 'left anteromedial basal segment', 'anteromedial basal segment');
  const kind =
    id === 'FMA68225'
      ? 'Bronchial tree'
      : id === 'FMA7386'
        ? 'Vessels'
        : id.startsWith('FMA')
          ? 'Branches'
          : 'Surface';
  return { label: location[0].toUpperCase() + location.slice(1) + ' · ' + code + ' · ' + kind, aliases };
}
