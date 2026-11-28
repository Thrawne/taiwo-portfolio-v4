"use client";

import { useEffect, useRef, useState } from "react";

const DESKTOP = 1280;
const PHONE = 640;

// A real, clickable copy of the product inside a browser frame. The page is
// rendered at desktop width and scaled to fit (or 1:1 on phones), and only loads once scrolled near.
export function LiveEmbed({ url, caption }: { url: string; caption?: string }) {
  const box = useRef<HTMLDivElement>(null);
  // On a phone, show the product's own mobile layout at 1:1 instead of a tiny desktop.
  const [frame, setFrame] = useState({ w: DESKTOP, s: 0.5 });
  const [load, setLoad] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      const fw = w < PHONE ? w : DESKTOP;
      setFrame({ w: fw, s: w / fw });
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setLoad(true), { rootMargin: "400px" });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const host = url.replace(/^https?:\/\//, "").replace(/\/$/, "");

  return (
    <figure className="figure wide">
      <div className="live">
        <div className="live-bar">
          <span className="live-dots" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <span className="live-url">{host}</span>
          <a className="live-open" href={url} target="_blank" rel="noreferrer">
            Open ↗
          </a>
        </div>
        <div ref={box} className="live-viewport" style={{ ["--s" as string]: frame.s, ["--fw" as string]: `${frame.w}px` }}>
          {load ? (
            <iframe src={url} title={`${host}, live`} loading="lazy" />
          ) : (
            <div className="live-poster caption">Loading {host}…</div>
          )}
        </div>
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
