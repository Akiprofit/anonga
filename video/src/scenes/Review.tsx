import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Grain, Vignette } from "../components/Grain";
import { Phone, Overlay, Ring } from "../components/Phone";
import { SceneShell } from "../components/SceneShell";
import { Fade, Kicker, Reveal } from "../components/Type";
import { colors, font } from "../theme";
import { SCENES } from "../timeline";

export const Review: React.FC = () => {
  const frame = useCurrentFrame() - SCENES.review.start;
  const { fps } = useVideoConfig();

  const enter = spring({
    frame: frame - 4,
    fps,
    config: { damping: 19, stiffness: 90, mass: 1 },
  });
  const zoom = interpolate(frame, [58, 104], [1, 1.03], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: (t) => 1 - Math.pow(1 - t, 3),
  });
  const ring = interpolate(frame, [58, 76], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SceneShell
      start={SCENES.review.start}
      end={SCENES.review.end}
      z={5}
      bg={colors.ink}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(900px 760px at 82% 18%, rgba(113,139,112,0.32), transparent 62%), radial-gradient(700px 600px at 8% 92%, rgba(133,75,85,0.2), transparent 65%)",
        }}
      />

      <div style={{ position: "absolute", left: 88, top: 112 }}>
        <Kicker color={colors.goldSoft} size={21}>
          Before you save
        </Kicker>
      </div>

      <div style={{ position: "absolute", left: 84, top: 164 }}>
        <Reveal delay={2}>
          <div
            style={{
              fontFamily: font.display,
              fontWeight: 600,
              fontSize: 116,
              lineHeight: 0.98,
              letterSpacing: "-0.035em",
              color: colors.paper,
            }}
          >
            Your deck.
          </div>
        </Reveal>
        <Reveal delay={10}>
          <div
            style={{
              fontFamily: font.display,
              fontStyle: "italic",
              fontWeight: 400,
              fontSize: 116,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              color: colors.goldSoft,
            }}
          >
            Your call.
          </div>
        </Reveal>
      </div>

      <Fade
        delay={24}
        duration={18}
        style={{ position: "absolute", left: 88, top: 412, width: 720 }}
      >
        <div
          style={{
            fontFamily: font.ui,
            fontSize: 32,
            lineHeight: 1.55,
            color: "rgba(228,235,221,0.76)",
          }}
        >
          Remove a card. Regenerate the set.
          <br />
          Save when it feels right.
        </div>
      </Fade>

      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translateY(${(1 - enter) * 180}px) scale(${(0.95 +
            enter * 0.05) * zoom})`,
          transformOrigin: "50% 62%",
          opacity: Math.min(1, enter * 1.5),
        }}
      >
        <div style={{ position: "absolute", left: 260, top: 546 }}>
          <Phone shot="review.png" width={560}>
            <Ring x={58} y={1996} w={964} h={146} progress={ring} radius={52} />
          </Phone>
        </div>
      </div>

      <Fade
        delay={72}
        duration={20}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1802,
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 54,
            height: 1,
            background: "rgba(243,239,229,0.45)",
            margin: "0 auto 22px",
          }}
        />
        <div
          style={{
            fontFamily: font.ui,
            fontWeight: 700,
            fontSize: 19,
            letterSpacing: "0.24em",
            color: "rgba(228,235,221,0.62)",
          }}
        >
          BACK · REGENERATE · SAVE DECK
        </div>
      </Fade>

      <Vignette strength={0.36} tint="8,16,12" />
      <Grain opacity={0.06} light />
    </SceneShell>
  );
};
