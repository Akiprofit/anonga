import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Grain, Vignette } from "../components/Grain";
import { Phone } from "../components/Phone";
import { SceneShell } from "../components/SceneShell";
import { Fade, Kicker } from "../components/Type";
import { colors, font } from "../theme";
import { SCENES } from "../timeline";

const ORANGE = "#B9762F";
const CARD_W = 800;
const CARD_H = 1020;

const dotLayer =
  "radial-gradient(rgba(60,40,10,0.15) 1.5px, transparent 1.5px)";

export const Play: React.FC = () => {
  const frame = useCurrentFrame() - SCENES.play.start;
  const { fps } = useVideoConfig();

  const push = interpolate(frame, [0, 38, 52], [1, 1.01, 1.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const screenOut = interpolate(frame, [38, 50], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cardIn = spring({
    frame: frame - 38,
    fps,
    config: { damping: 18, stiffness: 90, mass: 1 },
  });
  const cardScale = interpolate(frame, [0, 38, 78], [1.1, 1.1, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const flip = interpolate(frame, [48, 72], [0, 180], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const flipped = flip > 90;

  const ripple = interpolate(frame, [42, 58], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SceneShell
      start={SCENES.play.start}
      end={SCENES.play.end}
      z={4}
      bg={ORANGE}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(900px 700px at 50% 35%, rgba(255,229,180,0.22), transparent 65%)",
        }}
      />

      {/* the live app screen, pushing in */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-start",
          paddingTop: 150,
          transform: `scale(${push})`,
          transformOrigin: "50% 46%",
          opacity: screenOut,
        }}
      >
        <Phone shot="card-front.png" width={790} />
      </div>

      {/* the card itself, after the push-in */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: Math.min(1, cardIn * 1.6),
          transform: `scale(${cardScale})`,
          transformOrigin: "50% 50%",
        }}
      >
        <div style={{ position: "absolute", top: 96, left: 0, right: 0 }}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <LanguageToggle flipped={flipped} />
          </div>
          <Kicker
            color="rgba(255,246,226,0.72)"
            size={19}
            style={{ textAlign: "center", marginTop: 26 }}
          >
            Would you rather · 1 / 20
          </Kicker>
        </div>

        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 296,
            width: CARD_W,
            height: CARD_H,
            marginLeft: -CARD_W / 2,
            perspective: 2200,
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              height: "100%",
              transformStyle: "preserve-3d",
              transform: `rotateY(${flip}deg)`,
            }}
          >
            <CardFace
              tone="front"
              style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
            >
              <CardHeader label="◆  FUN & GAMES · WOULD YOU RATHER" />
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "0 54px",
                }}
              >
                <div
                  style={{
                    fontFamily: font.display,
                    fontWeight: 600,
                    fontSize: 69,
                    lineHeight: 1.22,
                    letterSpacing: "-0.015em",
                    color: "#241F15",
                    textAlign: "center",
                  }}
                >
                  Would you rather drive a jeepney for a day or a tricycle for a week?
                </div>
              </div>
              <div style={{ height: 112 }} />
              <CardFooter left="EN" right="TAP TO FLIP  ↻" dark />
            </CardFace>

            <CardFace
              tone="back"
              style={{
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
            >
              <CardHeader label="◆  SA TAGALOG" light />
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "0 50px",
                }}
              >
                <div
                  style={{
                    fontFamily: font.display,
                    fontStyle: "italic",
                    fontWeight: 400,
                    fontSize: 61,
                    lineHeight: 1.3,
                    color: colors.cardBackInk,
                    textAlign: "center",
                  }}
                >
                  Mas gusto mo bang magmaneho ng jeep nang isang araw o ng
                  tricycle nang isang linggo?
                </div>
              </div>
              <div style={{ height: 112 }} />
              <CardFooter left="TL" right="TAP TO FLIP BACK  ↻" />
            </CardFace>
          </div>

          {/* tap ripple */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "52%",
              width: 220,
              height: 220,
              marginLeft: -110,
              marginTop: -110,
              borderRadius: "50%",
              border: "2px solid rgba(255,246,226,0.85)",
              transform: `scale(${0.25 + ripple * 1.35})`,
              opacity: ripple === 0 || ripple === 1 ? 0 : Math.sin(Math.PI * ripple) * 0.8,
              pointerEvents: "none",
            }}
          />
        </div>

        <Fade
          delay={84}
          duration={20}
          style={{ position: "absolute", top: 1392, left: 0, right: 0 }}
        >
          <div
            style={{
              textAlign: "center",
              fontFamily: font.display,
              fontStyle: "italic",
              fontSize: 47,
              color: "rgba(255,246,226,0.9)",
            }}
          >
            One card. Two languages.
          </div>
        </Fade>

        <div
          style={{
            position: "absolute",
            top: 1502,
            left: "50%",
            width: 660,
            marginLeft: -330,
            display: "flex",
            gap: 5,
          }}
        >
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                height: 5,
                borderRadius: 3,
                background:
                  i === 0 ? "rgba(255,246,226,0.95)" : "rgba(255,246,226,0.24)",
              }}
            />
          ))}
        </div>

        <Fade
          delay={100}
          duration={20}
          style={{
            position: "absolute",
            top: 1572,
            left: 0,
            right: 0,
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: font.ui,
              fontWeight: 700,
              fontSize: 19,
              letterSpacing: "0.24em",
              color: "rgba(255,246,226,0.62)",
            }}
          >
            DRAW · SHUFFLE · SWIPE
          </div>
        </Fade>
      </div>

      <Vignette strength={0.3} tint="70,38,8" />
      <Grain opacity={0.07} light />
    </SceneShell>
  );
};

const LanguageToggle: React.FC<{ flipped: boolean }> = ({ flipped }) => (
  <div
    style={{
      position: "relative",
      width: 196,
      height: 62,
      borderRadius: 100,
      background: "rgba(29,24,16,0.28)",
      border: "1px solid rgba(255,246,226,0.35)",
      display: "flex",
      alignItems: "center",
      overflow: "hidden",
    }}
  >
    <div
      style={{
        position: "absolute",
        width: 94,
        height: 50,
        top: 5,
        left: flipped ? 97 : 5,
        borderRadius: 100,
        background: "rgba(255,246,226,0.94)",
        transition: "none",
      }}
    />
    {["EN", "TL"].map((label, i) => {
      const active = flipped === (i === 1);
      return (
        <div
          key={label}
          style={{
            position: "relative",
            width: 98,
            textAlign: "center",
            fontFamily: font.ui,
            fontWeight: 800,
            fontSize: 22,
            letterSpacing: "0.08em",
            color: active ? "#241F15" : "rgba(255,246,226,0.8)",
          }}
        >
          {label}
        </div>
      );
    })}
  </div>
);

const CardHeader: React.FC<{ label: string; light?: boolean }> = ({ label, light }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "46px 52px 0",
      fontFamily: font.ui,
      fontWeight: 700,
      fontSize: 18,
      letterSpacing: "0.16em",
      color: light ? "rgba(227,164,92,0.9)" : "rgba(36,31,21,0.66)",
    }}
  >
    <span>{label}</span>
    <span style={{ fontVariantNumeric: "tabular-nums" }}>1 / 20</span>
  </div>
);

const CardFooter: React.FC<{ left: string; right: string; dark?: boolean }> = ({
  left,
  right,
  dark,
}) => (
  <div
    style={{
      position: "absolute",
      left: 52,
      right: 52,
      bottom: 40,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      color: dark ? "rgba(36,31,21,0.62)" : "rgba(227,164,92,0.8)",
    }}
  >
    <span
      style={{
        border: "1px solid currentColor",
        borderRadius: 100,
        padding: "8px 18px",
        fontFamily: font.ui,
        fontWeight: 700,
        fontSize: 17,
        letterSpacing: "0.12em",
      }}
    >
      {left}
    </span>
    <span
      style={{
        fontFamily: font.ui,
        fontWeight: 700,
        fontSize: 17,
        letterSpacing: "0.16em",
      }}
    >
      {right}
    </span>
  </div>
);

const CardFace: React.FC<{
  tone: "front" | "back";
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ tone, style, children }) => {
  const base =
    tone === "front"
      ? "linear-gradient(150deg, rgba(255,246,226,0.2), rgba(255,246,226,0.07) 46%, rgba(255,246,226,0.15))"
      : "linear-gradient(155deg,#3B2C1C 0%,#1D1A16 55%,#171512 100%)";
  return (
  <div
    style={{
      position: "absolute",
      inset: 0,
      display: "flex",
      flexDirection: "column",
      borderRadius: 30,
      overflow: "hidden",
      backgroundImage: `${dotLayer}, ${base}`,
      backgroundSize: "24px 24px, 100% 100%",
      border: `1.5px solid ${
        tone === "back" ? "rgba(227,164,92,0.3)" : "rgba(255,246,226,0.55)"
      }`,
      boxShadow:
        tone === "back"
          ? "inset 0 1px 0 rgba(255,255,255,0.08), 0 40px 70px -30px rgba(60,30,5,0.75)"
          : "inset 0 1px 0 rgba(255,255,255,0.35), 0 40px 70px -30px rgba(60,30,5,0.65)",
      ...style,
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 16,
        border: "1px solid rgba(255,246,226,0.22)",
        borderRadius: 20,
        pointerEvents: "none",
      }}
    />
    {children}
  </div>
  );
};
