"use client";

import { useEffect, useState } from "react";

const hellos = ["hello", "bawo ni", "ndewo", "sannu", "bonjour", "hola", "ciao", "konnichiwa"];

// "good afternoon", in the visitor's own time. Tap it for another language.
export function Greeting() {
  const [text, setText] = useState("hello");
  const [n, setN] = useState(-1);

  useEffect(() => {
    const h = new Date().getHours();
    setText(h < 12 ? "good morning" : h < 18 ? "good afternoon" : "good evening");
  }, []);

  return (
    <button
      type="button"
      onClick={() => {
        const next = (n + 1) % hellos.length;
        setN(next);
        setText(hellos[next]);
      }}
      className="label"
      style={{ background: "none", border: 0, padding: 0, cursor: "pointer", font: "inherit", fontSize: 13 }}
      title="Say it in another language"
    >
      {text}
    </button>
  );
}
