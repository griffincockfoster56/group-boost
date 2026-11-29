import Svg, { Path } from "react-native-svg";

type P = { size?: number; color: string };
const base = (size: number, color: string) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const });

export const ArrowRight = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M5 12h14M13 6l6 6-6 6" /></Svg>
);
export const ArrowUpRight = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M7 17 17 7M8 7h9v9" /></Svg>
);
export const ChevronLeft = ({ size = 20, color }: P) => (
  <Svg {...base(size, color)}><Path d="m15 6-6 6 6 6" /></Svg>
);
export const XLogo = ({ size = 16, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z" />
  </Svg>
);
export const Copy = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M9 9h10v10H9zM5 15V5h10" /></Svg>
);
export const Bolt = ({ size = 18, color }: P) => (
  <Svg {...base(size, color)}><Path d="M13 3 5 14h6l-1 7 8-11h-6l1-7Z" /></Svg>
);
