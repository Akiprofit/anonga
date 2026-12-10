import React, { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

const FACES = [
  ["Fraunces", "fraunces-400.woff2", "400", "normal"],
  ["Fraunces", "fraunces-600.woff2", "600", "normal"],
  ["Fraunces", "fraunces-700.woff2", "700", "normal"],
  ["Fraunces", "fraunces-400-italic.woff2", "400", "italic"],
  ["Fraunces Wordmark", "fraunces-wordmark.woff2", "600", "normal"],
  ["Manrope", "manrope-400.woff2", "400", "normal"],
  ["Manrope", "manrope-600.woff2", "600", "normal"],
  ["Manrope", "manrope-700.woff2", "700", "normal"],
  ["Manrope", "manrope-800.woff2", "800", "normal"],
] as const;

export const Fonts: React.FC = () => {
  const [handle] = useState(() => delayRender("Loading AnoNga fonts"));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const faces = FACES.map(([family, file, weight, style]) => {
        const face = new FontFace(
          family,
          `url(${staticFile(`fonts/${file}`)}) format("woff2")`,
          { weight, style },
        );
        return face.load().then((loaded) => {
          (document.fonts as unknown as { add: (f: FontFace) => void }).add(loaded);
          return loaded;
        });
      });
      await Promise.all(faces);
      if (!cancelled) {
        setReady(true);
        continueRender(handle);
      }
    };
    load().catch((error) => {
      console.error("Font loading failed", error);
      continueRender(handle);
    });
    return () => {
      cancelled = true;
    };
  }, [handle]);

  return ready ? null : null;
};
