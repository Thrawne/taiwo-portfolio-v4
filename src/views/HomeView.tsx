"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Row } from "@/content/types";
import { useCms } from "@/cms/store";
import { Editable, type FocusRequest } from "@/cms/Editable";
import { EditableMedia } from "@/cms/EditableMedia";
import { IconPlus } from "@/cms/icons";
import { Reveal, RevealOnScroll } from "@/components/Reveal";

// In edit mode a link would navigate away mid-sentence, so it becomes a plain box.
function MaybeLink({ href, external, className, children }: { href?: string; external?: boolean; className?: string; children: ReactNode }) {
  const { editing } = useCms();
  if (!href || editing) return <div className={className}>{children}</div>;
  if (external)
    return (
      <a href={href} className={className} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function RowList({ list, soonTag }: { list: "explorations" | "mentions"; soonTag?: string }) {
  const { content, editing, mutate } = useCms();
  const rows: Row[] = content[list];
  return (
    <ul className="rows">
      {rows.map((r, i) => {
        const muted = soonTag && !r.href;
        return (
          <li key={i} className="row-wrap">
            <MaybeLink href={r.href} className={`row${muted ? " is-muted" : ""}`}>
              <div>
                <Editable className="row-title" path={[list, i, "title"]} value={r.title} placeholder="Title" />
                {muted && <span className="tag">{soonTag}</span>}
                <Editable as="div" className="row-line" path={[list, i, "line"]} value={r.line} placeholder="One line" />
              </div>
              <Editable className="row-year" path={[list, i, "year"]} value={r.year} placeholder="Year" />
            </MaybeLink>
            {editing && (
              <button type="button" className="row-del" aria-label="Remove" onClick={() => mutate((d) => void d[list].splice(i, 1))}>
                ×
              </button>
            )}
          </li>
        );
      })}
      {editing && (
        <li>
          <button
            type="button"
            className="row-add"
            onClick={() => mutate((d) => void d[list].push({ title: "", line: "", year: String(new Date().getFullYear()) }))}
          >
            <IconPlus /> Add
          </button>
        </li>
      )}
    </ul>
  );
}

export function HomeView() {
  const { content, editing, mutate } = useCms();
  const { site, home, projects, shots, mentions } = content;
  const ready = projects.filter((p) => p.ready);
  const pending = projects.filter((p) => !p.ready);
  const [focus, setFocus] = useState<{ i: number; req: FocusRequest } | null>(null);

  return (
    <div className="page">
      <section className="intro">
        <Reveal i={0}>
          <Editable as="h1" path={["site", "name"]} value={site.name} />
          <Editable as="p" className="role" path={["site", "role"]} value={site.role} />
        </Reveal>

        <Reveal i={1} className="prose">
          {home.intro.map((html, i) => (
            <Editable
              key={i}
              as="div"
              className="p"
              rich
              path={["home", "intro", i]}
              value={html}
              focusRequest={focus?.i === i ? focus.req : undefined}
              onEnter={(tail) => {
                mutate((d) => void d.home.intro.splice(i + 1, 0, tail));
                setFocus({ i: i + 1, req: { pos: "start", n: Date.now() } });
              }}
              onBackspaceAtStart={(empty) => {
                if (!empty || home.intro.length < 2) return;
                mutate((d) => void d.home.intro.splice(i, 1));
                setFocus({ i: Math.max(0, i - 1), req: { pos: "end", n: Date.now() } });
              }}
            />
          ))}
        </Reveal>

        <Reveal i={2}>
          <div className="avail">
            <span className="dot" aria-hidden />
            <Editable path={["site", "availability"]} value={site.availability} />
          </div>
          <div className="cta-row">
            <a className="btn btn-primary" href={editing ? undefined : site.cal} target="_blank" rel="noreferrer">
              <Editable path={["home", "ctaPrimary"]} value={home.ctaPrimary} />
            </a>
            <a className="btn btn-ghost" href={editing ? undefined : `mailto:${site.email}`}>
              <Editable path={["home", "ctaSecondary"]} value={home.ctaSecondary} />
            </a>
          </div>
        </Reveal>
      </section>

      <section className="section" id="work" style={{ scrollMarginTop: 80 }}>
        <Reveal i={3}>
          <Editable as="h2" className="label" path={["home", "labels", "work"]} value={home.labels.work} />
        </Reveal>
        <div className="featured">
          {ready.map((p, i) => {
            const pi = projects.indexOf(p);
            return (
              <RevealOnScroll key={p.slug}>
                <MaybeLink href={`/work/${p.slug}`} className="card">
                  <div className="card-media media-slot">
                    <EditableMedia path={["projects", pi, "cover"]} media={p.cover} eager={i === 0} />
                  </div>
                  <div className="card-meta">
                    <div>
                      <p className="card-title">
                        <Editable path={["projects", pi, "name"]} value={p.name} />{" "}
                        {editing ? (
                          <Link href={`/work/${p.slug}`} className="card-open">
                            Open →
                          </Link>
                        ) : (
                          <span className="card-arrow" aria-hidden>
                            ↗
                          </span>
                        )}
                      </p>
                      <Editable as="p" className="card-line" path={["projects", pi, "oneLiner"]} value={p.oneLiner} />
                    </div>
                    <Editable className="card-year" path={["projects", pi, "year"]} value={p.year} />
                  </div>
                </MaybeLink>
              </RevealOnScroll>
            );
          })}
        </div>
        {pending.length > 0 && (
          <ul className="rows" style={{ marginTop: 24 }}>
            {pending.map((p) => {
              const pi = projects.indexOf(p);
              return (
                <li key={p.slug} className="row is-muted">
                  <div>
                    <Editable className="row-title" path={["projects", pi, "name"]} value={p.name} />
                    <Editable className="tag" path={["projects", pi, "status"]} value={p.status} />
                    <Editable as="div" className="row-line" path={["projects", pi, "oneLiner"]} value={p.oneLiner} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="section">
        <Editable as="h2" className="label" path={["home", "labels", "shots"]} value={home.labels.shots} />
        <div className="shots">
          {shots.map((s, i) => (
            <RevealOnScroll key={i}>
              <figure className="shot" style={{ margin: 0 }}>
                <MaybeLink href={s.href} external>
                  <div className="shot-media media-slot">
                    <EditableMedia path={["shots", i, "media"]} media={s.media} />
                  </div>
                </MaybeLink>
                <figcaption>
                  <Editable as="b" path={["shots", i, "title"]} value={s.title} /> ·{" "}
                  <Editable path={["shots", i, "line"]} value={s.line} />
                </figcaption>
              </figure>
            </RevealOnScroll>
          ))}
        </div>
      </section>

      <section className="section">
        <Editable as="h2" className="label" path={["home", "labels", "explorations"]} value={home.labels.explorations} />
        <RowList list="explorations" soonTag="Soon" />
      </section>

      <section className="section">
        <Editable as="h2" className="label" path={["home", "labels", "process"]} value={home.labels.process} />
        <ol className="steps">
          {home.steps.map((s, i) => (
            <li key={i}>
              <div>
                <Editable as="h3" path={["home", "steps", i, "title"]} value={s.title} />
                <Editable as="p" path={["home", "steps", i, "body"]} value={s.body} />
              </div>
            </li>
          ))}
        </ol>
        <div style={{ marginTop: 20, display: "flex" }}>
          <MaybeLink href="/process" className="btn btn-ghost">
            <Editable path={["home", "processLink"]} value={home.processLink} />
          </MaybeLink>
        </div>
      </section>

      {(mentions.length > 0 || editing) && (
        <section className="section">
          <Editable as="h2" className="label" path={["home", "labels", "also"]} value={home.labels.also} />
          <RowList list="mentions" />
        </section>
      )}
    </div>
  );
}
