/**
 * Design tokens. The whole app reads from here, so a design variation is a
 * change to this file plus a few component shapes in components/ui.tsx.
 */
export const color = {
  bg: "#000000",
  surface: "#0c0d0e",
  raised: "#16181c",
  line: "#232528",
  text: "#ffffff",
  muted: "#8b8f94",
  faint: "#55595e",
  blue: "#1DA1F2",
  onBlue: "#ffffff",
  danger: "#f4212e",
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 40 } as const;

export const radius = { sm: 8, md: 14, pill: 999 } as const;

export const type = {
  display: { fontSize: 44, lineHeight: 46, fontWeight: "600", letterSpacing: -1.6 },
  title: { fontSize: 28, lineHeight: 32, fontWeight: "600", letterSpacing: -0.8 },
  body: { fontSize: 16, lineHeight: 22, fontWeight: "400" },
  label: { fontSize: 13, lineHeight: 18, fontWeight: "500" },
  number: { fontSize: 32, lineHeight: 34, fontWeight: "600", letterSpacing: -1, fontVariant: ["tabular-nums"] },
} as const;
