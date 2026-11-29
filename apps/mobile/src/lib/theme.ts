/**
 * Design tokens for variation 2, "Pale pills": pale gray screens, near-black
 * type, white cards, pill controls everywhere, Twitter blue as the only accent.
 * References: SOHub (pills, step panel, dropdown), Flowty, Dropbox.
 */
export const color = {
  bg: "#eff1f2",
  card: "#ffffff",
  well: "#dfe3e5",
  panel: "#d9e0e3",
  badgeLight: "#f0f6f8",
  line: "#d6dbde",
  rule: "#e2e6e8",
  text: "#0c1016",
  ink2: "#1e232c",
  muted: "#6e7479",
  faint: "#9aa0a5",
  tabMuted: "#8c939a",
  blue: "#1DA1F2",
  onDark: "#ffffff",
  danger: "#0c1016",
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 32 } as const;

export const radius = { sm: 12, md: 22, lg: 28, pill: 999 } as const;

export const font = {
  regular: "InterTight_400Regular",
  medium: "InterTight_500Medium",
} as const;

const t = (fontSize: number, lineHeight: number, fontFamily: string, letterSpacing = 0) => ({ fontSize, lineHeight, fontFamily, letterSpacing });

export const type = {
  giant: t(186, 150, font.medium, -14),
  hero: t(40, 41, font.medium, -1.2),
  title: t(28, 31, font.medium, -0.7),
  h3: t(17, 22, font.medium, -0.2),
  body: t(15, 21, font.regular, -0.15),
  bodyMedium: t(15, 21, font.medium, -0.15),
  small: t(13, 18, font.regular),
  smallMedium: t(13, 18, font.medium),
  tiny: t(11, 14, font.regular),
  number: t(22, 26, font.medium, -0.4),
} as const;

/** SOHub's pill ease: cubic-bezier(.22,.68,0,1); icon conveyor overshoots with (.22,.68,0,1.5). */
export const ease = { pill: [0.22, 0.68, 0, 1] as const, conveyor: [0.22, 0.68, 0, 1.5] as const, ms: 500 };
