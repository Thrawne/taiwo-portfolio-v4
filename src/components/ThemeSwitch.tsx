"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const KEY = "theme";

const Sun = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

const Moon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
  </svg>
);

const system = (): Theme => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

// Follows the system until you pick one; your pick is remembered in this browser.
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const set = document.documentElement.dataset.theme as Theme | undefined;
    setTheme(set ?? system());
    if (set) return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => !document.documentElement.dataset.theme && setTheme(system());
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const pick = (t: Theme) => {
    document.documentElement.dataset.theme = t;
    try {
      localStorage.setItem(KEY, t);
    } catch {}
    setTheme(t);
  };

  return (
    <div className="theme-switch" role="group" aria-label="Colour theme">
      {(["light", "dark"] as const).map((t) => (
        <button key={t} type="button" aria-label={`${t[0].toUpperCase()}${t.slice(1)} mode`} aria-pressed={theme === t} onClick={() => pick(t)}>
          {theme === t && <motion.span layoutId="theme-thumb" className="theme-thumb" transition={{ type: "spring", duration: 0.35, bounce: 0.15 }} />}
          {t === "light" ? <Sun /> : <Moon />}
        </button>
      ))}
    </div>
  );
}

// Runs before paint so a saved choice never flashes the wrong theme.
export const themeScript = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
