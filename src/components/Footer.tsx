"use client";

import { useCms } from "@/cms/store";

export function Footer() {
  const { site } = useCms().content;
  return (
    <footer className="page">
      <div className="footer">
        <span>
          © {new Date().getFullYear()} {site.name}. All rights reserved or whatever.
        </span>
        <nav aria-label="Elsewhere">
          <a href={`mailto:${site.email}`}>Email</a>
          <a href={site.x} target="_blank" rel="noreferrer">
            X
          </a>
          <a href={site.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        </nav>
      </div>
    </footer>
  );
}
