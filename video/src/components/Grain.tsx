import React from "react";

const noise = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="240" height="240" filter="url(#n)"/></svg>`,
);

export const Grain: React.FC<{ opacity?: number; light?: boolean }> = ({
  opacity = 0.055,
  light = false,
}) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      backgroundImage: `url("data:image/svg+xml,${noise}")`,
      backgroundSize: "240px 240px",
      opacity,
      mixBlendMode: light ? "screen" : "multiply",
      pointerEvents: "none",
    }}
  />
);

export const Vignette: React.FC<{ strength?: number; tint?: string }> = ({
  strength = 0.16,
  tint = "38,61,50",
}) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: `radial-gradient(120% 90% at 50% 38%, rgba(${tint},0) 42%, rgba(${tint},${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);
