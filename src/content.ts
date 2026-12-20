/** All landing page copy for Campus Menu Lab (DIT University pilot concept). */
export const BRAND = 'Campus Menu Lab';

export const NAV = [
  {label: 'Problem', href: '#problem'},
  {label: 'Workflow', href: '#how-it-works'},
  {label: 'Features', href: '#features'},
  {label: 'Dashboards', href: '#stakeholders'},
];

export const HEADLINE = {
  left: ['Taste', 'the'],
  right: ['unmet', 'demand.'],
};

export const DEFINITION = {
  word: 'me·nu · lab',
  kind: 'n.',
  text: 'The practice of turning scattered campus cravings into demand-backed experiments.',
};

export const PITCH =
  'A student-powered food intelligence platform connecting unmet campus cravings with restaurant menu experiments and measurable outcomes — DIT University pilot concept.';

export const CTA = {
  primary: 'Launch platform',
  secondary: 'See how it works',
};

/** Specimen callout marks pinned to 3D points on the rotating culinary sculpture. */
export const MARKS = [
  {
    anchor: 'rim',
    key: 'signals',
    fallbackValue: '14 signals',
    label: 'Demo demand captured',
    side: 'right' as const,
  },
  {
    anchor: 'bowl',
    key: 'topScore',
    fallbackValue: '76 / 100',
    label: 'Top opportunity score',
    side: 'right' as const,
  },
  {
    anchor: 'cloche',
    key: 'clusters',
    fallbackValue: '12 clusters',
    label: 'Active dish groups',
    side: 'left' as const,
  },
];

export const CAPTION = {
  fig: 'Fig. 1',
  title: 'Campus Culinary Vessel',
  credit: 'Procedural WebGL2 · 4×4 Bayer dither print',
};
