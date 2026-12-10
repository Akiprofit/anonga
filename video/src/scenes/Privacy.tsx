import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Grain, Vignette } from "../components/Grain";
import { SceneShell } from "../components/SceneShell";
import { Fade, Kicker, Reveal } from "../components/Type";
import { colors, font } from "../theme";
import { SCENES } from "../timeline";

const ITEMS = [
  { icon: "account", text: "No account." },
  { icon: "ads", text: "No ads." },
  { icon: "tracking", text: "No tracking." },
] as const;

export const Privacy: React.FC = () => {
  const frame = useCurrentFrame() - SCENES.privacy.start;
  const { fps } = useVideoConfig();
  const stamp = spring({
    frame: frame - 142,
    fps,
    config: { damping: 12, stiffness: 130, mass: 0.8 },
  });

  return (
    <SceneShell
      start={SCENES.privacy.start}
      end={SCENES.privacy.end}
      z={6}
      bg={colors.ink}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(800px 700px at 85% 12%, rgba(113,139,112,0.3), transparent 62%), radial-gradient(700px 600px at 5% 95%, rgba(133,75,85,0.22), transparent 65%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -100,
          bottom: 120,
          fontFamily: font.display,
          fontStyle: "italic",
          fontSize: 720,
          lineHeight: 1,
          color: "rgba(168,185,156,0.045)",
          transform: "rotate(-8deg)",
        }}
      >
        ?
      </div>

      <div style={{ position: "absolute", left: 96, top: 140 }}>
        <Kicker color={colors.goldSoft} size={22}>
          Private by default
        </Kicker>
      </div>

      <div style={{ position: "absolute", left: 92, top: 190 }}>
        <Reveal delay={2}>
          <div
            style={{
              fontFamily: font.display,
              fontWeight: 600,
              fontSize: 132,
              lineHeight: 1.05,
              letterSpacing: "-0.04em",
              color: colors.paper,
            }}
          >
            Yours alone.
          </div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 96, top: 430 }}>
        {ITEMS.map((item, index) => (
          <Reveal key={item.text} delay={16 + index * 26} distance={80}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 34,
                height: 172,
              }}
            >
              <div
                style={{
                  width: 94,
                  height: 94,
                  borderRadius: 47,
                  border: "1px solid rgba(168,185,156,0.42)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: colors.goldSoft,
                }}
              >
                <Icon name={item.icon} />
              </div>
              <div
                style={{
                  fontFamily: font.display,
                  fontWeight: 400,
                  fontSize: 100,
                  letterSpacing: "-0.02em",
                  color: colors.paper,
                }}
              >
                {item.text.replace(".", "")}
                <span style={{ color: colors.goldSoft }}>.</span>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <Fade
        delay={104}
        duration={20}
        style={{ position: "absolute", left: 96, top: 1040, width: 860 }}
      >
        <div
          style={{
            width: 80,
            height: 1,
            background: colors.goldSoft,
            opacity: 0.6,
            marginBottom: 40,
          }}
        />
        <div
          style={{
            fontFamily: font.display,
            fontStyle: "italic",
            fontSize: 62,
            lineHeight: 1.3,
            color: colors.goldSoft,
          }}
        >
          Everything stays on your phone.
        </div>
      </Fade>

      <Fade delay={122} duration={18} style={{ position: "absolute", left: 96, top: 1280 }}>
        <div
          style={{
            fontFamily: font.ui,
            fontSize: 27,
            lineHeight: 1.6,
            letterSpacing: "0.02em",
            color: "rgba(228,235,221,0.62)",
          }}
        >
          No sign-in. No analytics. No cloud.
          <br />
          Your backup is a file you own.
        </div>
      </Fade>

      <div
        style={{
          position: "absolute",
          right: 92,
          top: 1440,
          padding: "20px 30px",
          border: "3px solid rgba(180,122,125,0.85)",
          borderRadius: 12,
          color: "#C98D90",
          fontFamily: font.ui,
          fontWeight: 800,
          fontSize: 30,
          letterSpacing: "0.18em",
          transform: `rotate(-7deg) scale(${0.6 + stamp * 0.4})`,
          opacity: stamp * 0.9,
        }}
      >
        100% OFFLINE
      </div>

      <div
        style={{
          position: "absolute",
          left: 96,
          bottom: 80,
          fontFamily: font.ui,
          fontWeight: 700,
          fontSize: 19,
          letterSpacing: "0.24em",
          color: "rgba(228,235,221,0.4)",
        }}
      >
        ANDROID · 5.1 AND NEWER
      </div>

      <Vignette strength={0.4} tint="8,16,12" />
      <Grain opacity={0.06} light />
    </SceneShell>
  );
};

const Icon: React.FC<{ name: "account" | "ads" | "tracking" }> = ({ name }) => {
  if (name === "account") {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <circle cx="20" cy="16" r="7" />
        <path d="M8 39c1.5-8 6-12 12-12s10.5 4 12 12" />
        <path d="M33 18l10 10M43 18L33 28" />
      </svg>
    );
  }
  if (name === "ads") {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <path d="M9 19v10h7l12 8V11l-12 8H9z" />
        <path d="M32 17c2.5 2 4 4.4 4 7s-1.5 5-4 7" />
        <path d="M8 8l32 32" />
      </svg>
    );
  }
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M6 24s7-11 18-11 18 11 18 11-7 11-18 11S6 24 6 24z" />
      <circle cx="24" cy="24" r="5" />
      <path d="M7 7l34 34" />
    </svg>
  );
};
