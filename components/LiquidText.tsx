import { Fragment } from "react";
import { LIQUID_WORDS } from "@/lib/liquidTitles";

/**
 * A card title in liquid chrome: each word is a cut from one sheet of rendered
 * words (.liquid-word, scripts/liquid-titles), laid over the real word, so the
 * title wraps like any other text and every card shares a single image. A title
 * with a word that isn't on the sheet is CSS chrome throughout, never a mix.
 */
export default function LiquidText({ text }: { text: string }) {
  const words = text.split(" ");
  if (!words.every((w) => w in LIQUID_WORDS)) return <span className="metal-text metal-small">{text}</span>;
  return words.map((word, i) => {
    const [x, y, w] = LIQUID_WORDS[word];
    return (
      <Fragment key={i}>
        {i > 0 && " "}
        <span
          className="liquid-word"
          style={{ ["--x" as string]: `${-x}em`, ["--y" as string]: `${-y}em`, ["--w" as string]: `${w}em` }}
        >
          {word}
        </span>
      </Fragment>
    );
  });
}
