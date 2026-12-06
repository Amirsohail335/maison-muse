"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";

export type ProductAccordionItem = { id: string; title: string; content: string };

export function ProductDetailsAccordion({ items }: { items: ProductAccordionItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="divide-y divide-[#e8dfd5] border-y border-[#e8dfd5]">
      {items.map((item) => {
        const isOpen = openId === item.id;
        const panelId = `product-detail-${item.id}`;
        return (
          <section key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-sm font-medium text-[#2C2520] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6B2D38]"
            >
              {item.title}
              <ChevronDown
                size={18}
                aria-hidden="true"
                className={`shrink-0 text-[#6B2D38] transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  key={panelId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <p className="max-w-prose pb-5 text-sm leading-6 text-[#71655e]">{item.content}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        );
      })}
    </div>
  );
}
