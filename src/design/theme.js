export const COLORS = {
  // Surfaces
  night: '#070D1A',
  bg: '#0B1428',
  bgApp: '#0E1931',
  panel: '#152749',
  panelLight: '#1E3763',
  panelSoft: '#182D53',
  panelDeep: '#0A1327',
  outline: '#04070F',
  sceneSky: '#12264B',
  sceneSkyTop: '#172F5D',
  sceneGround: '#18414B',
  sceneGrass: '#2F6D5A',

  // Text
  ink: '#F7F3E3',
  inkSoft: '#D4DCF0',
  muted: '#899FC5',
  dim: '#5D7399',

  // Accents
  cyan: '#35D6F4',
  cyanDark: '#148AB4',
  cyanDeep: '#0C5A7C',
  cyanLight: '#B9F8FF',
  water: '#21BFE8',
  waterDeep: '#127AA0',
  lime: '#B7F45B',
  limeDark: '#4F8F2B',
  limeInk: '#102A16',
  amber: '#FFC857',
  amberDark: '#B87B22',
  amberInk: '#3B2600',
  coral: '#FF6B7A',
  coralDark: '#B23A52',
  coralInk: '#3B0B16',
  purple: '#A98BFF',
  purpleDark: '#5F45B5',
  pink: '#FF8AD8',
  success: '#7BE495',
  white: '#FFFFFF',
  black: '#000000',
};

export const FONTS = {
  press: 'PressStart2P',
  body: 'VT323',
};

export const TYPE = {
  hero: { fontFamily: FONTS.press, fontSize: 18, lineHeight: 28, color: COLORS.ink },
  title: { fontFamily: FONTS.press, fontSize: 12, lineHeight: 20, color: COLORS.ink },
  label: { fontFamily: FONTS.press, fontSize: 8, lineHeight: 14, color: COLORS.ink, letterSpacing: 0.3 },
  micro: { fontFamily: FONTS.press, fontSize: 7, lineHeight: 12, color: COLORS.muted },
  body: { fontFamily: FONTS.body, fontSize: 21, lineHeight: 23, color: COLORS.inkSoft },
  bodySmall: { fontFamily: FONTS.body, fontSize: 18, lineHeight: 20, color: COLORS.inkSoft },
  bodyLarge: { fontFamily: FONTS.body, fontSize: 26, lineHeight: 28, color: COLORS.ink },
  number: { fontFamily: FONTS.press, fontSize: 19, lineHeight: 28, color: COLORS.ink },
  numberSmall: { fontFamily: FONTS.press, fontSize: 12, lineHeight: 19, color: COLORS.ink },
};

// Reusable pixel palette for icons.
export const ICON_PALETTE = {
  light: { x: COLORS.ink, h: COLORS.white, d: COLORS.muted },
  cyan: { x: COLORS.cyan, h: COLORS.cyanLight, d: COLORS.cyanDark },
  lime: { x: COLORS.lime, h: COLORS.ink, d: COLORS.limeDark },
  amber: { x: COLORS.amber, h: COLORS.ink, d: COLORS.amberDark },
  coral: { x: COLORS.coral, h: COLORS.ink, d: COLORS.coralDark },
  purple: { x: COLORS.purple, h: COLORS.ink, d: COLORS.purpleDark },
  muted: { x: COLORS.muted, h: COLORS.inkSoft, d: COLORS.dim },
  dim: { x: COLORS.dim, h: COLORS.muted, d: COLORS.panelDeep },
  ink: { x: COLORS.bg, h: COLORS.panelLight, d: COLORS.outline },
  cloud: { x: COLORS.inkSoft, h: COLORS.white, d: COLORS.muted },
  sun: { x: COLORS.amber, h: COLORS.ink, d: COLORS.amberDark },
  rain: { x: COLORS.cyan, h: COLORS.ink, d: COLORS.cyanDark },
  snow: { x: COLORS.ink, h: COLORS.cyanLight, d: COLORS.muted },
  storm: { x: COLORS.muted, h: COLORS.amber, d: COLORS.dim },
};
