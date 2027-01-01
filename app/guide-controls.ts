// The Guide. Every control uses the name shown on its button or menu.
export type GuideRow = { does: string; how: string; touch?: string; explore?: boolean };

/** What a new visitor needs. Rows marked `explore` have no control in a lab or in Compare. */
export const basics: GuideRow[] = [
  { does: 'Turn the body', how: 'Drag', touch: 'Drag with one finger' },
  { does: 'Zoom', how: 'Scroll or pinch', touch: 'Pinch' },
  { does: 'Read about a part', how: 'Click it', touch: 'Tap it' },
  { does: 'Find a part by name', how: 'Search anatomy', explore: true },
  { does: 'See one system alone', how: 'Choose it in Layers', explore: true },
  { does: 'Separate the body', how: 'Pull apart', explore: true },
  { does: 'Bring everything back', how: 'Whole body', explore: true },
];

export const more: GuideRow[] = [
  { does: 'Move the view', how: 'Shift + drag or right-drag', touch: 'Drag with two fingers' },
  { does: 'Move one piece', how: 'Pull apart, then drag it', explore: true },
  { does: 'Cut through the body', how: 'Section, then scroll the image', touch: 'Section, then swipe the image', explore: true },
  { does: 'Hide or show a system', how: 'The eye in Layers', explore: true },
  { does: 'Start again', how: 'Reset' },
];

export const shortcuts: [name: string, keys: string[]][] = [
  ['Turn the body', ['←', '→', '↑', '↓']],
  ['Zoom', ['+', '-']],
  ['Search anatomy', ['/', /Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl+K']],
  ['Layers', ['L']],
  ['Whole body', ['1']],
  ['Pull apart', ['2']],
  ['Spread 100%', ['3']],
  ['Section', ['S']],
  ['See it alone', ['I']],
  ['Zoom to it', ['F']],
  ['Fade the rest', ['G']],
  ['Hide', ['H']],
  ['Save structure', ['B']],
  ['Fit to view', ['0']],
  ['Move the view', ['P']],
  ['Reset', ['R']],
  ['Rotate view', ['O']],
  ['Move pieces on or off', ['M']],
  ['Move system, organ or part', ['Q', 'W', 'E']],
  ['Undo move, Redo move', ['Z', 'Y']],
  ['Put back', ['X']],
  ['Region layers', ['[', ']']],
  ['Guide', ['?']],
  ['Close', ['Esc']],
];
