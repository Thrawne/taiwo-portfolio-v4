"use client";

import { useCms } from "@/cms/store";
import { Editable } from "@/cms/Editable";
import { Reveal } from "@/components/Reveal";
import { IconPlus } from "@/cms/icons";

export function ProcessView() {
  const { content, editing, canEdit, mutate } = useCms();
  const { process: pr, site, home } = content;
  return (
    <div className="page">
      <section className="intro">
        <Reveal i={0}>
          <Editable as="h1" path={["process", "title"]} value={pr.title} />
          <Editable as="p" className="role" path={["process", "subtitle"]} value={pr.subtitle} />
        </Reveal>
        <Reveal i={1}>
          <ol className="steps" style={{ marginTop: 16 }}>
            {pr.steps.map((s, i) => (
              <li key={i} className="row-wrap">
                <div>
                  <Editable as="h3" path={["process", "steps", i, "title"]} value={s.title} placeholder="Step" />
                  <Editable as="p" path={["process", "steps", i, "body"]} value={s.body} placeholder="What happens" />
                </div>
                {editing && (
                  <button type="button" className="row-del" aria-label="Remove step" onClick={() => mutate((d) => void d.process.steps.splice(i, 1))}>
                    ×
                  </button>
                )}
              </li>
            ))}
          </ol>
          {editing && (
            <button type="button" className="row-add" onClick={() => mutate((d) => void d.process.steps.push({ title: "", body: "" }))}>
              <IconPlus /> Add step
            </button>
          )}
        </Reveal>
        {canEdit && (pr.note || editing) && (
          <div className="todo">
            <b>To fill in:</b> <Editable path={["process", "note"]} value={pr.note} placeholder="Note to self" />
          </div>
        )}
        <Reveal i={2}>
          <div className="cta-row" style={{ marginTop: 40 }}>
            <a className="btn btn-primary" href={site.cal} target="_blank" rel="noreferrer">
              {home.ctaPrimary}
            </a>
            <a className="btn btn-ghost" href={`mailto:${site.email}`}>
              {home.ctaSecondary}
            </a>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
