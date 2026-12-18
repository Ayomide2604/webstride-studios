"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ScrollProgress } from "./components/motion";

/**
 * Page transition: a calm fade-and-rise on every route change, plus the
 * purple scroll-progress bar. The /v1 dashboard is left completely alone.
 */
export default function Template({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  if (pathname?.startsWith("/v1")) {
    return <>{children}</>;
  }

  return (
    <>
      <ScrollProgress />
      <motion.div
        key={pathname}
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reduceMotion ? 0 : 0.45,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {children}
      </motion.div>
    </>
  );
}
