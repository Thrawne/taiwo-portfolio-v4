"use client";

import { motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";

import type { Sticker } from "@/content/types";

// A pile of things you can drag around. Last-grabbed sits on top.
export function Pile({ items }: { items: Sticker[] }) {
  const area = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState(items.map((_, i) => i));
  const reduce = useReducedMotion();

  return (
    <div ref={area} className="pile">
      {items.map((s, i) => (
        <motion.div
          key={s.label}
          className="sticker"
          drag
          dragConstraints={area}
          dragElastic={0.15}
          dragTransition={{ power: 0.25, timeConstant: 220 }}
          onPointerDown={() => setOrder((o) => [...o.filter((n) => n !== i), i])}
          style={{ left: `${s.x}%`, top: `${s.y}%`, zIndex: order.indexOf(i) + 1 }}
          initial={reduce ? false : { opacity: 0, scale: 0.8, rotate: 0 }}
          animate={{ opacity: 1, scale: 1, rotate: s.r }}
          whileDrag={{ scale: 1.08, rotate: 0 }}
          transition={{ type: "spring", duration: 0.5, bounce: 0.3, delay: reduce ? 0 : 0.15 + i * 0.04 }}
        >
          {s.label}
        </motion.div>
      ))}
    </div>
  );
}
