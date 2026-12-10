import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";

type Props = {
  start: number;
  end: number;
  z: number;
  bg: string;
  children: React.ReactNode;
  noEntry?: boolean;
};

export const SceneShell: React.FC<Props> = ({
  start,
  z,
  bg,
  children,
  noEntry,
}) => {
  const frame = useCurrentFrame();
  const local = frame - start;
  const enter = noEntry
    ? 0
    : interpolate(local, [0, 19], [100, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.32, 0.72, 0, 1),
      });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: z,
        backgroundColor: bg,
        transform: `translateY(${enter}%)`,
        overflow: "hidden",
        boxShadow:
          local >= 0 && enter > 0.5
            ? "0 -40px 80px rgba(20,25,20,0.25)"
            : undefined,
      }}
    >
      {children}
    </div>
  );
};
