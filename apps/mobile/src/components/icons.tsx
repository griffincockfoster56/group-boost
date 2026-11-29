import Svg, { Circle, Path, Rect } from "react-native-svg";

type P = { size?: number; color: string };
const base = (size: number, color: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: color,
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export const ArrowRight = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M5 12h14M13 6l6 6-6 6" /></Svg>
);
export const ArrowLeft = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M19 12H5M11 6l-6 6 6 6" /></Svg>
);
export const ArrowUpRight = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M7 17 17 7M8 7h9v9" /></Svg>
);
export const ChevronLeft = ({ size = 20, color }: P) => (
  <Svg {...base(size, color)}><Path d="M15 6l-6 6 6 6" /></Svg>
);
export const ChevronDown = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M7 10l5 5 5-5" /></Svg>
);
export const XLogo = ({ size = 16, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.9 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" />
  </Svg>
);
export const Copy = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Rect x={8} y={8} width={11} height={11} rx={2} /><Path d="M5 15V5h10" /></Svg>
);
export const Refresh = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M19 12a7 7 0 1 1-2-4.9" /><Path d="M19 4v4h-4" /></Svg>
);
export const Check = ({ size = 16, color }: P) => (
  <Svg {...base(size, color)}><Path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
);
export const Bolt = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" /></Svg>
);
export const Bell = ({ size = 20, color }: P) => (
  <Svg {...base(size, color)}><Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Z" /><Path d="M10 20.5h4" /></Svg>
);
export const Heart = ({ size = 16, color }: P) => (
  <Svg {...base(size, color)}><Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" /></Svg>
);
export const Repost = ({ size = 16, color }: P) => (
  <Svg {...base(size, color)}><Path d="M7 7h10l-2.5-2.5M17 17H7l2.5 2.5M17 7v5M7 17v-5" /></Svg>
);
export const Reply = ({ size = 16, color }: P) => (
  <Svg {...base(size, color)}><Path d="M5 5h14v10H10l-4 4v-4H5z" /></Svg>
);
export const Quote = ({ size = 16, color }: P) => (
  <Svg {...base(size, color)}><Rect x={4} y={5} width={16} height={14} rx={2} /><Path d="M8 10h8M8 14h5" /></Svg>
);
export const Feed = ({ size = 20, color }: P) => (
  <Svg {...base(size, color)}><Path d="M4 6h16M4 12h16M4 18h10" /></Svg>
);
export const Board = ({ size = 20, color }: P) => (
  <Svg {...base(size, color)}><Path d="M6 20V11M12 20V5M18 20v-6" /></Svg>
);
export const Group = ({ size = 20, color }: P) => (
  <Svg {...base(size, color)}>
    <Circle cx={9} cy={9} r={3.2} />
    <Path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
    <Path d="M15.5 6.2a3 3 0 0 1 0 5.6M17 14.2a5 5 0 0 1 3.5 4.8" />
  </Svg>
);
export const Plus = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M12 5v14M5 12h14" /></Svg>
);
export const Close = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M6 6l12 12M18 6 6 18" /></Svg>
);

export const ENGAGEMENT_ICON = { like: Heart, repost: Repost, reply: Reply, quote: Quote } as const;
