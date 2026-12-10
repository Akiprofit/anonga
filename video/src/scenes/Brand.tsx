import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Grain, Vignette } from "../components/Grain";
import { SceneShell } from "../components/SceneShell";
import { Fade, Kicker, Reveal } from "../components/Type";
import { Wordmark } from "../components/Wordmark";
import { colors, font } from "../theme";
import { SCENES } from "../timeline";

export const Brand: React.FC = () => {
  const frame = useCurrentFrame() - SCENES.brand.start;
  const { fps } = useVideoConfig();
  const icon = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 110, mass: 0.9 },
  });
  const drift = interpolate(frame, [0, 171], [8, -6]);

  return (
    <SceneShell
      start={SCENES.brand.start}
      end={SCENES.brand.end}
      z={1}
      bg={colors.paper}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(900px 700px at 72% 12%, rgba(168,185,156,0.32), transparent 65%), radial-gradient(700px 600px at 12% 88%, rgba(234,227,214,0.7), transparent 70%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 1080,
          height: 1080,
          borderRadius: "50%",
          border: "1px solid rgba(113,139,112,0.22)",
          left: 10,
          top: 470,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 780,
          height: 780,
          borderRadius: "50%",
          border: "1px solid rgba(133,75,85,0.12)",
          left: 150,
          top: 620,
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translateY(${drift}px)`,
          textAlign: "center",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 330,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            transform: `scale(${0.6 + icon * 0.4})`,
            opacity: icon,
          }}
        >
          <div
            style={{
              width: 196,
              height: 196,
              borderRadius: 48,
              overflow: "hidden",
              boxShadow:
                "0 2px 3px rgba(38,61,50,0.12), 0 26px 50px -20px rgba(38,61,50,0.45)",
            }}
          >
            <Img
              src={staticFile("icon.png")}
              style={{ width: "100%", height: "100%", display: "block" }}
            />
          </div>
        </div>

        <div style={{ position: "absolute", top: 580, left: 0, right: 0 }}>
          <Reveal delay={9} bleed={56}>
            <Wordmark size={194} ink={colors.ink} mark={colors.rose} />
          </Reveal>
        </div>

        <Fade delay={28} duration={22} style={{ position: "absolute", top: 830, left: 0, right: 0 }}>
          <div
            style={{
              width: 92,
              height: 1,
              background: colors.gold,
              margin: "0 auto 34px",
              opacity: 0.75,
            }}
          />
          <div
            style={{
              fontFamily: font.display,
              fontStyle: "italic",
              fontSize: 62,
              lineHeight: 1.2,
              color: colors.inkSoft,
            }}
          >
            A deck for every conversation.
          </div>
        </Fade>

        <Fade delay={48} duration={20} style={{ position: "absolute", top: 1070, left: 0, right: 0 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 26,
              fontFamily: font.ui,
              fontWeight: 700,
              fontSize: 23,
              letterSpacing: "0.2em",
              color: colors.muted,
            }}
          >
            <span>302 QUESTIONS</span>
            <span style={{ color: colors.gold }}>·</span>
            <span>5 DECKS</span>
            <span style={{ color: colors.gold }}>·</span>
            <span>EN / TL</span>
          </div>
        </Fade>
      </div>

      <Fade delay={66} duration={22}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 1390,
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: 60,
              height: 1,
              background: colors.gold,
              opacity: 0.5,
              margin: "0 auto 28px",
            }}
          />
          <div
            style={{
              fontFamily: font.ui,
              fontWeight: 700,
              fontSize: 21,
              letterSpacing: "0.28em",
              color: colors.inkSoft,
            }}
          >
            SWIPE · FLIP · TALK
          </div>
          <div
            style={{
              fontFamily: font.display,
              fontStyle: "italic",
              fontSize: 30,
              color: colors.muted,
              marginTop: 16,
            }}
          >
            For solo, couples, and friends.
          </div>
        </div>
      </Fade>

      <div style={{ position: "absolute", left: 90, bottom: 120 }}>
        <Kicker color={colors.inkSoft} size={19}>
          The conversation collection
        </Kicker>
      </div>
      <div
        style={{
          position: "absolute",
          right: 90,
          bottom: 118,
          fontFamily: font.ui,
          fontSize: 21,
          letterSpacing: "0.08em",
          color: colors.faint,
        }}
      >
        EST. 2026 · PH
      </div>

      <Vignette strength={0.1} tint="90,80,50" />
      <Grain opacity={0.05} />
    </SceneShell>
  );
};
