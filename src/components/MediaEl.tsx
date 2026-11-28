import type { Media } from "@/content/types";
import { InViewVideo } from "./InViewVideo";

export function MediaEl({ media, eager = false }: { media: Media; eager?: boolean }) {
  if (media.kind === "video" || media.src.endsWith(".mp4")) {
    return <InViewVideo src={media.src} label={media.alt} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={media.src} alt={media.alt} loading={eager ? "eager" : "lazy"} decoding="async" />;
}

export function Figure({ media }: { media: Media }) {
  return (
    <figure className={`figure${media.wide ? " wide" : ""}`}>
      <div className="frame">
        <MediaEl media={media} />
      </div>
      {media.caption && <figcaption>{media.caption}</figcaption>}
    </figure>
  );
}
