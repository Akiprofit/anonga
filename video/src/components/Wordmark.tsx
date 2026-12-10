import React from "react";
import { font } from "../theme";

type Props = {
  size: number;
  ink: string;
  mark: string;
};

/**
 * The AnoNga wordmark.
 *
 * Fraunces, set tight. The question mark is the italic cut in a second colour,
 * which is the move the app itself makes on its title screen. Reveal() masks
 * this at lineHeight 1, so any caller must give it enough bleed for the `g`
 * descender — see the `bleed` prop on Reveal.
 */
export const Wordmark: React.FC<Props> = ({ size, ink, mark }) => (
  <div
    style={{
      fontFamily: font.display,
      fontWeight: 600,
      fontSize: size,
      lineHeight: 1,
      letterSpacing: "-0.045em",
      color: ink,
    }}
  >
    AnoNga
    <span style={{ fontStyle: "italic", fontWeight: 400, color: mark }}>?</span>
  </div>
);
