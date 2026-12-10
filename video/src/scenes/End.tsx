import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Grain, Vignette } from "../components/Grain";
import { SceneShell } from "../components/SceneShell";
import { Fade, Kicker, Reveal } from "../components/Type";
import { Wordmark } from "../components/Wordmark";
import { colors, font } from "../theme";
import { SCENES } from "../timeline";

export const End: React.FC = () => {
  const frame = useCurrentFrame() - SCENES.end.start;
  const { fps } = useVideoConfig();
  const icon = spring({
    frame: frame - 4,
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.9 },
  });
  const cta = spring({
    frame: frame - 40,
    fps,
    config: { damping: 16, stiffness: 110, mass: 0.9 },
  });
  const shine = interpolate(frame, [66, 104], [-40, 140], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const pulse = 1 + Math.sin(Math.max(0, frame - 90) / 12) * 0.012;

  return (
    <SceneShell
      start={SCENES.end.start}
      end={SCENES.end.end}
      z={7}
      bg={colors.ink}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(800px 620px at 50% 24%, rgba(113,139,112,0.42), transparent 64%), radial-gradient(700px 600px at 88% 88%, rgba(133,75,85,0.22), transparent 65%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          right: -90,
          bottom: -170,
          fontFamily: font.display,
          fontStyle: "italic",
          fontSize: 780,
          lineHeight: 1,
          color: "rgba(168,185,156,0.04)",
          transform: "rotate(-6deg)",
        }}
      >
        ?
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 252, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            width: 200,
            height: 200,
            borderRadius: 50,
            overflow: "hidden",
            transform: `scale(${0.65 + icon * 0.35})`,
            opacity: icon,
            boxShadow: "0 30px 60px -24px rgba(0,0,0,0.7)",
          }}
        >
          <Img
            src={staticFile("icon.png")}
            style={{ width: "100%", height: "100%", display: "block" }}
          />
        </div>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 500, textAlign: "center" }}>
        <Reveal delay={8} bleed={50}>
          <Wordmark size={172} ink={colors.paper} mark={colors.goldSoft} />
        </Reveal>
        <Fade delay={20} duration={20}>
          <div
            style={{
              fontFamily: font.display,
              fontStyle: "italic",
              fontSize: 49,
              color: "rgba(228,235,221,0.8)",
              marginTop: 34,
            }}
          >
            A deck for every conversation.
          </div>
        </Fade>
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 872,
          display: "flex",
          justifyContent: "center",
          transform: `translateY(${(1 - cta) * 60}px) scale(${pulse})`,
          opacity: Math.min(1, cta * 1.5),
        }}
      >
        <div
          style={{
            position: "relative",
            width: 650,
            height: 116,
            borderRadius: 100,
            background: colors.paper,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 26,
            overflow: "hidden",
            boxShadow:
              "0 2px 3px rgba(0,0,0,0.2), 0 26px 50px -22px rgba(0,0,0,0.65)",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: -40,
              bottom: -40,
              left: `${shine}%`,
              width: 90,
              background:
                "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.55), rgba(255,255,255,0))",
              transform: "rotate(18deg)",
              opacity: 0.7,
            }}
          />
          <span
            style={{
              fontFamily: font.ui,
              fontWeight: 800,
              fontSize: 38,
              letterSpacing: "-0.01em",
              color: colors.ink,
            }}
          >
            Download the APK
          </span>
          <span
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              background: colors.ink,
              color: colors.paper,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
            }}
          >
            →
          </span>
        </div>
      </div>

      <Fade delay={54} duration={18}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 1020,
            textAlign: "center",
            fontFamily: font.ui,
            fontWeight: 600,
            fontSize: 30,
            letterSpacing: "0.02em",
            color: "rgba(228,235,221,0.72)",
          }}
        >
          github.com/Akiprofit/anonga
        </div>
      </Fade>

      <Fade delay={64} duration={18}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 1108,
            textAlign: "center",
            fontFamily: font.ui,
            fontWeight: 700,
            fontSize: 20,
            letterSpacing: "0.22em",
            color: "rgba(168,185,156,0.8)",
          }}
        >
          FREE · ANDROID 5.1+ · OFFLINE
        </div>
      </Fade>

      <Fade delay={72} duration={20}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 1246,
            textAlign: "center",
            fontFamily: font.ui,
            fontWeight: 700,
            fontSize: 21,
            letterSpacing: "0.22em",
            color: "rgba(168,185,156,0.72)",
          }}
        >
          302 QUESTIONS · 5 DECKS · EN / TL
        </div>
      </Fade>

      <Fade delay={84} duration={20}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 1416,
            textAlign: "center",
            fontFamily: font.display,
            fontStyle: "italic",
            fontSize: 34,
            lineHeight: 1.5,
            color: "rgba(243,239,229,0.5)",
          }}
        >
          For slow evenings, long drives,
          <br />
          and the people you keep choosing.
        </div>
      </Fade>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 96,
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 48,
            height: 1,
            background: "rgba(168,185,156,0.3)",
            margin: "0 auto 24px",
          }}
        />
        <Kicker color="rgba(168,185,156,0.5)" size={17}>
          The conversation collection
        </Kicker>
      </div>

      <Vignette strength={0.4} tint="8,16,12" />
      <Grain opacity={0.06} light />
    </SceneShell>
  );
};
