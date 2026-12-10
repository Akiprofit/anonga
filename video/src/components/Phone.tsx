import React from "react";
import { Img, staticFile } from "remotion";
import { colors } from "../theme";

type PhoneProps = {
  shot: string;
  width: number;
  style?: React.CSSProperties;
  screenStyle?: React.CSSProperties;
  children?: React.ReactNode;
  frame?: number;
};

export const Phone: React.FC<PhoneProps> = ({
  shot,
  width,
  style,
  screenStyle,
  children,
  frame = 9,
}) => {
  return (
    <div
      style={{
        width,
        borderRadius: width * 0.1,
        padding: frame,
        background: "linear-gradient(160deg,#33352f,#141511 60%)",
        boxShadow:
          "0 2px 2px rgba(0,0,0,0.25), 0 40px 80px -28px rgba(24,30,24,0.55), 0 90px 120px -60px rgba(24,30,24,0.5)",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: "1080 / 2320",
          overflow: "hidden",
          borderRadius: width * 0.082,
          background: colors.paper,
          ...screenStyle,
        }}
      >
        <Img
          src={staticFile(`shots/${shot}`)}
          style={{
            position: "absolute",
            top: "-3.448%",
            left: 0,
            width: "100%",
            display: "block",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(115deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 28%, rgba(255,255,255,0) 72%, rgba(255,255,255,0.06) 100%)",
            pointerEvents: "none",
          }}
        />
        {children}
      </div>
    </div>
  );
};

/** Position something over a phone screenshot using the 1080x2400 source pixels. */
export const Overlay: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ x, y, w, h, children, style }) => (
  <div
    style={{
      position: "absolute",
      left: `${(x / 1080) * 100}%`,
      top: `${((y - 80) / 2320) * 100}%`,
      width: `${(w / 1080) * 100}%`,
      height: `${(h / 2320) * 100}%`,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Ring: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  progress: number;
  radius?: number;
  color?: string;
}> = ({ x, y, w, h, progress, radius = 30, color = "#EBD9A9" }) => {
  const grow = 0.92 + progress * 0.08;
  return (
    <Overlay
      x={x}
      y={y}
      w={w}
      h={h}
      style={{
        border: `3px solid ${color}`,
        borderRadius: radius,
        boxShadow: `0 0 0 6px rgba(235,217,169,${0.14 * progress}), 0 0 34px rgba(235,217,169,${0.5 * progress})`,
        opacity: progress,
        transform: `scale(${grow})`,
      }}
    />
  );
};
