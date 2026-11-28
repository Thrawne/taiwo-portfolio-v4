"use client";

import { useCms } from "@/cms/store";
import { Editable } from "@/cms/Editable";
import { Reveal } from "@/components/Reveal";
import { Pile } from "@/components/Pile";
import { Greeting } from "@/components/Greeting";

export function AboutView() {
  const { content, editing, canEdit } = useCms();
  const a = content.about;
  return (
    <div className="page">
      <section className="intro">
        <Reveal i={0}>
          <Greeting />
        </Reveal>
        <Reveal i={1} className="prose">
          <Editable as="div" className="p" rich path={["about", "body"]} value={a.body} placeholder="A few honest lines about you" />
        </Reveal>
        {canEdit && (a.note || editing) && (
          <div className="todo">
            <b>To fill in:</b> <Editable path={["about", "note"]} value={a.note} placeholder="Note to self" />
          </div>
        )}

        <Reveal i={2}>
          <Pile items={a.stickers} />
          <Editable as="p" className="label" style={{ textAlign: "center" }} path={["about", "pileCaption"]} value={a.pileCaption} />
        </Reveal>
        {canEdit && (a.pileNote || editing) && (
          <div className="todo">
            <b>To fill in:</b> <Editable path={["about", "pileNote"]} value={a.pileNote} placeholder="Note to self" />
          </div>
        )}

        <Reveal i={3} className="prose">
          <Editable as="div" className="p" style={{ marginTop: 32 }} rich path={["about", "outro"]} value={a.outro} />
        </Reveal>
      </section>
    </div>
  );
}
