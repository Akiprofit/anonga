import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Grain, Vignette } from "../components/Grain";
import { Phone } from "../components/Phone";
import { SceneShell } from "../components/SceneShell";
import { Fade, Kicker, Reveal } from "../components/Type";
import { colors, font } from "../theme";
import { SCENES } from "../timeline";

const DECKS = [
  { name: "Getting to Know", count: 61, color: colors.clay },
  { name: "In a Relationship", count: 61, color: colors.purple },
  { name: "Friends", count: 60, color: colors.sage },
  { name: "Faith & Life", count: 60, color: colors.forest },
  { name: "Fun & Games", count: 60, color: colors.orange },
];

export const Decks: React.FC = () => {
  const frame = useCurrentFrame() - SCENES.decks.start;
  const { fps } = useVideoConfig();
  const enter = spring({
    frame: frame - 8,
    fps,
    config: { damping: 18, stiffness: 90, mass: 1 },
  });
  const push = interpolate(frame, [0, 297], [1, 1.03]);

  return (
    <SceneShell
      start={SCENES.decks.start}
      end={SCENES.decks.end}
      z={2}
      bg={colors.paper}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(800px 700px at 15% 8%, rgba(228,235,221,0.55), transparent 65%), radial-gradient(700px 600px at 95% 80%, rgba(234,227,214,0.8), transparent 70%)",
        }}
      />

      <div style={{ position: "absolute", left: 90, top: 148 }}>
        <Kicker color={colors.inkSoft} size={21}>
          The collection
        </Kicker>
      </div>

      <div
        style={{
          position: "absolute",
          left: 84,
          top: 196,
          width: 470,
          transform: `scale(${push})`,
          transformOrigin: "left top",
        }}
      >
        <Reveal delay={4} distance={60}>
          <div
            style={{
              fontFamily: font.display,
              fontWeight: 600,
              fontSize: 236,
              lineHeight: 0.82,
              letterSpacing: "-0.06em",
              color: colors.ink,
            }}
          >
            302
          </div>
        </Reveal>
        <Reveal delay={11} bleed={22}>
          <div
            style={{
              fontFamily: font.display,
              fontStyle: "italic",
              fontWeight: 400,
              fontSize: 86,
              lineHeight: 1.1,
              color: colors.rose,
              marginTop: 18,
            }}
          >
            questions.
          </div>
        </Reveal>
      </div>

      <Fade
        delay={22}
        duration={18}
        style={{ position: "absolute", left: 90, top: 552, width: 430 }}
      >
        <div
          style={{
            fontFamily: font.ui,
            fontSize: 33,
            lineHeight: 1.5,
            color: colors.muted,
          }}
        >
          Five decks, every mood.
          <br />
          In English and Taglish.
        </div>
      </Fade>

      <div style={{ position: "absolute", left: 90, top: 706, width: 440 }}>
        {DECKS.map((deck, index) => (
          <Reveal key={deck.name} delay={30 + index * 6} distance={70}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                height: 96,
                borderBottom:
                  index === DECKS.length - 1
                    ? "none"
                    : "1px solid rgba(41,40,32,0.12)",
              }}
            >
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  background: deck.color,
                  marginRight: 20,
                }}
              />
              <div
                style={{
                  fontFamily: font.ui,
                  fontWeight: 700,
                  fontSize: 31,
                  color: colors.ink,
                  flex: 1,
                }}
              >
                {deck.name}
              </div>
              <div
                style={{
                  fontFamily: font.display,
                  fontSize: 36,
                  color: colors.faint,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {deck.count}
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <Fade
        delay={66}
        duration={20}
        style={{ position: "absolute", left: 90, top: 1268 }}
      >
        <div style={{ display: "flex", gap: 14, marginBottom: 22 }}>
          <div
            style={{
              padding: "14px 26px",
              borderRadius: 100,
              background: colors.ink,
              color: colors.paper,
              fontFamily: font.ui,
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: "0.12em",
            }}
          >
            ENGLISH
          </div>
          <div
            style={{
              padding: "14px 26px",
              borderRadius: 100,
              border: "1.5px solid rgba(41,40,32,0.28)",
              color: colors.ink,
              fontFamily: font.ui,
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: "0.12em",
            }}
          >
            TAGLISH
          </div>
        </div>
        <div
          style={{
            fontFamily: font.display,
            fontStyle: "italic",
            fontSize: 38,
            color: colors.inkSoft,
          }}
        >
          Every question reads in both.
        </div>
      </Fade>

      <div
        style={{
          position: "absolute",
          left: 578,
          top: 292,
          transform: `translateY(${(1 - enter) * 120}px) rotate(${
            -5 + enter * 3.4
          }deg) scale(${0.94 + enter * 0.06})`,
          opacity: Math.min(1, enter * 1.4),
        }}
      >
        <Phone shot="home.png" width={434} />
      </div>

      <Vignette strength={0.13} tint="90,80,50" />
      <Grain opacity={0.05} />
    </SceneShell>
  );
};
