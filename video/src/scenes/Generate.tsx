import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Grain, Vignette } from "../components/Grain";
import { Phone, Ring } from "../components/Phone";
import { SceneShell } from "../components/SceneShell";
import { Fade, Kicker, Reveal } from "../components/Type";
import { colors, font } from "../theme";
import { SCENES } from "../timeline";

export const Generate: React.FC = () => {
  const frame = useCurrentFrame() - SCENES.generate.start;
  const { fps } = useVideoConfig();
  const enter = spring({
    frame: frame - 4,
    fps,
    config: { damping: 18, stiffness: 95, mass: 1 },
  });
  const ring = interpolate(frame, [34, 56], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SceneShell
      start={SCENES.generate.start}
      end={SCENES.generate.end}
      z={3}
      bg={colors.ink}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(900px 700px at 80% 10%, rgba(113,139,112,0.35), transparent 60%), radial-gradient(700px 800px at 10% 90%, rgba(133,75,85,0.18), transparent 65%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -40,
          top: 60,
          fontFamily: font.display,
          fontStyle: "italic",
          fontSize: 560,
          color: "rgba(168,185,156,0.045)",
          lineHeight: 1,
        }}
      >
        ✳
      </div>

      <div style={{ position: "absolute", left: 88, top: 120 }}>
        <Kicker color={colors.goldSoft} size={22}>
          Make it yours
        </Kicker>
      </div>

      <div style={{ position: "absolute", left: 84, top: 174, width: 940 }}>
        <Reveal delay={4}>
          <div
            style={{
              fontFamily: font.display,
              fontWeight: 600,
              fontSize: 112,
              lineHeight: 1,
              letterSpacing: "-0.035em",
              color: colors.paper,
            }}
          >
            Generate a deck.
          </div>
        </Reveal>
      </div>

      <Fade
        delay={20}
        duration={18}
        style={{ position: "absolute", left: 88, top: 318, width: 740 }}
      >
        <div
          style={{
            fontFamily: font.ui,
            fontSize: 32,
            lineHeight: 1.55,
            color: "rgba(228,235,221,0.78)",
          }}
        >
          Pick a theme, a focus, and a size.
          <br />
          Even Would You Rather. Preview before you save.
        </div>
      </Fade>

      <div
        style={{
          position: "absolute",
          left: 238,
          top: 596,
          transform: `translateY(${(1 - enter) * 170}px) scale(${
            0.95 + enter * 0.05
          }) rotate(${1.6 - enter * 1.6}deg)`,
          opacity: Math.min(1, enter * 1.5),
        }}
      >
        <Phone shot="generate.png" width={604}>
          <Ring x={230} y={907} w={360} h={118} progress={ring} radius={58} />
        </Phone>
      </div>

      <Fade
        delay={40}
        duration={20}
        style={{ position: "absolute", left: 88, top: 470 }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontFamily: font.ui,
            fontWeight: 700,
            fontSize: 20,
            letterSpacing: "0.2em",
            color: "rgba(228,235,221,0.6)",
          }}
        >
          <span>THEME</span>
          <span style={{ color: colors.goldSoft }}>→</span>
          <span>FOCUS</span>
          <span style={{ color: colors.goldSoft }}>→</span>
          <span>SIZE</span>
          <span style={{ color: colors.goldSoft }}>→</span>
          <span>PREVIEW</span>
        </div>
      </Fade>

      <Vignette strength={0.34} tint="8,16,12" />
      <Grain opacity={0.06} light />
    </SceneShell>
  );
};
