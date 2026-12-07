import React from "react";
import type { ImageCredit } from "@/types/packages";

type PhotoCreditProps = {
  credit?: ImageCredit;
  /** Link author to the photo source and license to its deed. Off inside clickable cards. */
  linked?: boolean;
  className?: string;
};

/** Small "Photo: Author / License" line, positioned over the bottom-right of an image. */
const PhotoCredit: React.FC<PhotoCreditProps> = ({ credit, linked = false, className }) => {
  if (!credit) return null;
  const linkClass = "underline decoration-white/40 hover:decoration-white";
  return (
    <span
      className={
        className ??
        "absolute bottom-1.5 right-1.5 z-10 max-w-[calc(100%-12px)] truncate rounded px-1.5 py-0.5 bg-black/55 text-white/90 text-[10px] leading-tight"
      }
    >
      Photo:{" "}
      {linked && credit.source ? (
        <a href={credit.source} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {credit.author}
        </a>
      ) : (
        credit.author
      )}{" "}
      /{" "}
      {linked && credit.licenseUrl ? (
        <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer license" className={linkClass}>
          {credit.license}
        </a>
      ) : (
        credit.license
      )}
    </span>
  );
};

export default PhotoCredit;
