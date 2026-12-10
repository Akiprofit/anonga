import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, font } from "../theme";

export const Kicker: React.FC<{
  children: React.ReactNode;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, color = colors.gold, size = 24, style }) => (
  <div
    style={{
      fontFamily: font.ui,
      fontWeight: 700,
      fontSize: size,
      letterSpacing: "0.24em",
      textTransform: "uppercase",
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Reveal: React.FC<{
  delay?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  distance?: number;
  /**
   * Extra room under the text, in px.
   *
   * The mask clips at the text box, and generous display type sits at
   * lineHeight <= 1, where the box is shorter than the glyphs. Without this
   * the descenders of g, q, y and j are sliced off flat. The padding extends
   * the clip; the matching negative margin keeps the layout unchanged.
   */
  bleed?: number;
}> = ({ delay = 0, children, style, distance = 100, bleed = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({
    frame: frame - delay,
    fps,
    config: { damping: 24, stiffness: 120, mass: 0.9 },
  });
  return (
    <div style={{ overflow: "hidden", marginBottom: -bleed, ...style }}>
      <div
        style={{
          transform: `translateY(${(1 - p) * distance}%)`,
          willChange: "transform",
          paddingBottom: bleed,
        }}
      >
        {children}
      </div>
    </div>
  );
};

export const Fade: React.FC<{
  delay?: number;
  duration?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ delay = 0, duration = 18, children, style }) => {
  const frame = useCurrentFrame();
  const p = Math.max(0, Math.min(1, (frame - delay) / duration));
  return (
    <div style={{ opacity: p, ...style }}>{children}</div>
  );
};
