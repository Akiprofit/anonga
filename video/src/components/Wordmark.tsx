import React from "react";
import { colors } from "../theme";

type Props = {
  size: number;
  ink: string;
  mark: string;
};

/**
 * The AnoNga wordmark.
 *
 * Uses the wordmark cut of Fraunces (scripts/make_wordmark_font.py), where the
 * `g` descender is joined to the bowl — the stock roman `g` draws it as a
 * separate swash that reads as a broken glyph at display sizes.
 */
export const Wordmark: React.FC<Props> = ({ size, ink, mark }) => (
  <div
    style={{
      fontFamily: "Fraunces Wordmark",
      fontWeight: 600,
      fontSize: size,
      lineHeight: 1,
      letterSpacing: "-0.045em",
      color: ink,
    }}
  >
    AnoNga
    <span
      style={{
        fontFamily: "Fraunces",
        fontStyle: "italic",
        fontWeight: 400,
        color: mark,
      }}
    >
      ?
    </span>
  </div>
);
