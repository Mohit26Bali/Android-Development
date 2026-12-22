import Svg, { Circle, Path, Rect } from "react-native-svg";

// Small line icons drawn with SVG, so the app does not depend on emoji
// (emoji look different on every phone).
export type IconName =
  | "menu"
  | "search"
  | "close"
  | "cart"
  | "user"
  | "pin"
  | "box"
  | "chart"
  | "robot"
  | "logout"
  | "chevronRight"
  | "chevronLeft"
  | "plus"
  | "list"
  | "send"
  | "check"
  | "share"
  | "sort"
  | "refresh";

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

export default function Icon({
  name,
  size = 22,
  color = "#1f2933",
  strokeWidth = 2,
}: IconProps) {
  const line = {
    stroke: color,
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === "menu" && <Path d="M4 6h16M4 12h16M4 18h16" {...line} />}
      {name === "search" && (
        <>
          <Circle cx="11" cy="11" r="7" {...line} />
          <Path d="M20 20l-4-4" {...line} />
        </>
      )}
      {name === "close" && <Path d="M6 6l12 12M18 6L6 18" {...line} />}
      {name === "cart" && (
        <>
          <Path
            d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 8H6"
            {...line}
          />
          <Circle cx="9" cy="20" r="1.5" fill={color} />
          <Circle cx="17" cy="20" r="1.5" fill={color} />
        </>
      )}
      {name === "user" && (
        <>
          <Circle cx="12" cy="8" r="4" {...line} />
          <Path d="M4 21c0-4 4-6 8-6s8 2 8 6" {...line} />
        </>
      )}
      {name === "pin" && (
        <>
          <Path
            d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"
            {...line}
          />
          <Circle cx="12" cy="10" r="2.5" {...line} />
        </>
      )}
      {name === "box" && (
        <Path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10" {...line} />
      )}
      {name === "chart" && <Path d="M5 20v-6M12 20V6M19 20V10" {...line} />}
      {name === "robot" && (
        <>
          <Rect x="4" y="8" width="16" height="11" rx="3" {...line} />
          <Path d="M12 8V5.5M9 17h6" {...line} />
          <Circle cx="12" cy="4" r="1" fill={color} />
          <Circle cx="9" cy="13" r="1.2" fill={color} />
          <Circle cx="15" cy="13" r="1.2" fill={color} />
        </>
      )}
      {name === "logout" && (
        <Path
          d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 16l4-4-4-4M20 12H9"
          {...line}
        />
      )}
      {name === "chevronRight" && <Path d="M9 6l6 6-6 6" {...line} />}
      {name === "chevronLeft" && <Path d="M15 6l-6 6 6 6" {...line} />}
      {name === "plus" && <Path d="M12 5v14M5 12h14" {...line} />}
      {name === "list" && (
        <Path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" {...line} />
      )}
      {name === "send" && (
        <Path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" {...line} />
      )}
      {name === "check" && <Path d="M5 13l4 4L19 7" {...line} />}
      {name === "share" && (
        <Path
          d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13"
          {...line}
        />
      )}
      {name === "sort" && (
        <Path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" {...line} />
      )}
      {name === "refresh" && (
        <Path
          d="M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4"
          {...line}
        />
      )}
    </Svg>
  );
}
