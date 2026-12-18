"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";

export type FaqItem = { q: string; a: string };

/** Animated FAQ accordion — same copy and styling hooks as the old <details> list. */
export default function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const reduceMotion = useReducedMotion();

  return (
    <div className="faq-list">
      {items.map((item, index) => {
        const open = openIndex === index;
        return (
          <div className="card border-0 shadow-sm mb-3 faq-item" key={item.q}>
            <button
              type="button"
              className="faq-button card-body p-4 fw-bold" style={{ padding: "1.5rem" }}
              aria-expanded={open}
              onClick={() => setOpenIndex(open ? null : index)}
            >
              <span>{item.q}</span>
              <span
                aria-hidden="true"
                className={open ? "faq-icon is-open" : "faq-icon"}
              >
                +
              </span>
            </button>
            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  key="panel"
                  initial={{
                    height: 0,
                    opacity: 0,
                  }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ overflow: "hidden" }}
                >
                  <div className="px-4 pb-4 text-body-secondary">{item.a}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
