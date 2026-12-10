import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Fonts } from "./components/Fonts";
import { colors, font } from "./theme";

/**
 * The cover image for the promo.
 *
 * It is not a frame from the film: a gallery tile has to work at 200 px wide,
 * where only the copy and the mark survive. So it is the film's hook line at
 * poster scale, with the product's numbers and the wordmark anchoring the
 * bottom. Rendered as a still and embedded in the MP4 as cover art.
 */
export const Thumbnail: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(168deg,#25392E 0%,#17251D 58%,#101B15 100%)",
        fontFamily: font.display,
      }}
    >
      <Fonts />

      {/* warm light pooling behind the mark */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(60% 40% at 50% 88%, rgba(199,123,98,0.22) 0%, rgba(199,123,98,0) 70%)",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(52% 34% at 18% 12%, rgba(168,185,156,0.12) 0%, rgba(168,185,156,0) 72%)",
        }}
      />

      {/* top row */}
      <div
        style={{
          position: "absolute",
          left: 96,
          top: 200,
          right: 96,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            fontFamily: font.ui,
            fontWeight: 800,
            fontSize: 25,
            letterSpacing: "0.26em",
            textTransform: "uppercase",
            color: colors.goldSoft,
          }}
        >
          Anong tanong mo?
        </div>
        <div
          style={{
            fontFamily: font.ui,
            fontWeight: 700,
            fontSize: 24,
            letterSpacing: "0.16em",
            color: colors.paper,
            border: `1px solid rgba(228,235,221,0.34)`,
            borderRadius: 999,
            padding: "12px 24px 12px 28px",
          }}
        >
          0:57
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 96,
          top: 268,
          width: 64,
          height: 2,
          background: colors.goldSoft,
          opacity: 0.75,
        }}
      />

      {/* hook line */}
      <div
        style={{
          position: "absolute",
          left: 96,
          top: 392,
          width: 960,
          fontSize: 120,
          fontWeight: 600,
          lineHeight: 1.05,
          letterSpacing: "-0.03em",
          color: colors.paper,
        }}
      >
        Some questions
        <br />
        are hard to
        <br />
        <span style={{ fontStyle: "italic", color: colors.goldSoft }}>
          ask out loud.
        </span>
      </div>

      {/* the numbers */}
      <div
        style={{
          position: "absolute",
          left: 96,
          top: 792,
          display: "flex",
          gap: 14,
        }}
      >
        {["302 questions", "5 decks", "EN / TL"].map((label) => (
          <div
            key={label}
            style={{
              fontFamily: font.ui,
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "rgba(228,235,221,0.82)",
              border: "1px solid rgba(228,235,221,0.2)",
              borderRadius: 999,
              padding: "11px 22px",
            }}
          >
            {label}
          </div>
        ))}
      </div>


      {/* a real card, at poster scale */}
      <div
        style={{
          position: "absolute",
          left: 96,
          top: 900,
          width: 888,
          height: 430,
          background: colors.paperRaised,
          borderRadius: 30,
          transform: "rotate(-1.4deg)",
          boxShadow:
            "0 2px 3px rgba(0,0,0,0.34), 0 34px 70px -26px rgba(0,0,0,0.62)",
          padding: "44px 52px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontFamily: font.ui,
            fontWeight: 700,
            fontSize: 19,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: colors.rose,
          }}
        >
          <span>Deep talk</span>
          <span style={{ color: colors.faint }}>1 / 20</span>
        </div>
        <div
          style={{
            fontSize: 60,
            fontWeight: 600,
            lineHeight: 1.22,
            letterSpacing: "-0.018em",
            color: colors.ink,
            marginTop: 30,
          }}
        >
          What advice did your father give you that was really painful?
        </div>
        <div
          style={{
            position: "absolute",
            right: 52,
            bottom: 36,
            fontFamily: font.ui,
            fontWeight: 700,
            fontSize: 17,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: colors.faint,
          }}
        >
          Tap to flip
        </div>
      </div>

      {/* footer */}
      <div
        style={{
          position: "absolute",
          left: 96,
          right: 96,
          top: 1512,
          height: 1,
          background: "rgba(228,235,221,0.16)",
        }}
      />

      <div
        style={{
          position: "absolute",
          left: 96,
          top: 1576,
          display: "flex",
          alignItems: "center",
          gap: 30,
        }}
      >
        <div
          style={{
            width: 132,
            height: 132,
            borderRadius: 34,
            overflow: "hidden",
            boxShadow: "0 18px 40px -18px rgba(0,0,0,0.8)",
          }}
        >
          <Img
            src={staticFile("icon.png")}
            style={{ width: "100%", height: "100%", display: "block" }}
          />
        </div>
        <div>
          <div
            style={{
              fontSize: 104,
              fontWeight: 600,
              lineHeight: 1,
              letterSpacing: "-0.045em",
              color: colors.paper,
            }}
          >
            AnoNga
            <span
              style={{
                fontStyle: "italic",
                fontWeight: 400,
                color: colors.goldSoft,
              }}
            >
              ?
            </span>
          </div>
          <div
            style={{
              fontFamily: font.ui,
              fontSize: 30,
              fontWeight: 600,
              letterSpacing: "0.01em",
              color: "rgba(228,235,221,0.66)",
              marginTop: 14,
            }}
          >
            A deck for every conversation.
          </div>
        </div>
      </div>

      {/* grain */}
      <AbsoluteFill
        style={{
          opacity: 0.14,
          mixBlendMode: "overlay",
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E\")",
          backgroundSize: "160px 160px",
        }}
      />
    </AbsoluteFill>
  );
};
