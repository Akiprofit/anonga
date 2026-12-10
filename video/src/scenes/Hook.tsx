import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Grain, Vignette } from "../components/Grain";
import { SceneShell } from "../components/SceneShell";
import { Kicker, Reveal, Fade } from "../components/Type";
import { colors, font } from "../theme";
import { SCENES } from "../timeline";

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, 150], [1, 1.035]);

  return (
    <SceneShell
      start={SCENES.hook.start}
      end={SCENES.hook.end}
      z={0}
      bg={colors.ink}
      noEntry
    >
      <Vignette strength={0.42} tint="8,16,12" />
      <div
        style={{
          position: "absolute",
          right: -120,
          top: 420,
          fontFamily: font.display,
          fontStyle: "italic",
          fontSize: 820,
          lineHeight: 1,
          color: "rgba(168,185,156,0.06)",
          transform: "rotate(6deg)",
        }}
      >
        ?
      </div>

      <div style={{ position: "absolute", left: 96, top: 128 }}>
        <Kicker color={colors.goldSoft} size={22}>
          Anong tanong mo?
        </Kicker>
        <div
          style={{
            width: 64,
            height: 2,
            background: colors.goldSoft,
            marginTop: 22,
            opacity: 0.7,
          }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          left: 96,
          top: 470,
          width: 900,
          transform: `scale(${drift})`,
          transformOrigin: "left center",
        }}
      >
        <Reveal delay={6} bleed={30}>
          <div style={line}>Some questions</div>
        </Reveal>
        <Reveal delay={15} bleed={30}>
          <div style={line}>are hard to</div>
        </Reveal>
        <Reveal delay={24} bleed={30}>
          <div style={{ ...line, fontStyle: "italic", color: colors.goldSoft }}>
            ask out loud.
          </div>
        </Reveal>
      </div>

      <Fade delay={76} duration={22} style={{ position: "absolute", left: 96, top: 1270 }}>
        <div
          style={{
            fontFamily: font.ui,
            fontSize: 30,
            lineHeight: 1.6,
            color: "rgba(243,239,229,0.66)",
            width: 660,
          }}
        >
          A small deck of questions for the people
          <br />
          you keep choosing.
        </div>
      </Fade>

      <Grain opacity={0.07} light />
    </SceneShell>
  );
};

const line: React.CSSProperties = {
  fontFamily: font.display,
  fontWeight: 600,
  fontSize: 124,
  lineHeight: 1.04,
  letterSpacing: "-0.025em",
  color: colors.paper,
};
