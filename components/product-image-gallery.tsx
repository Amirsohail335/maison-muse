"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";

export function ProductImageGallery({ images, productName }: { images: string[]; productName: string }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const pointerStartX = useRef<number | null>(null);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest("button")) return;
    if (event.button !== 0) return;
    pointerStartX.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (pointerStartX.current === null) return;
    const distance = event.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(distance) < 48) return;
    setActiveIndex((current) => Math.max(0, Math.min(images.length - 1, current + (distance < 0 ? 1 : -1))));
  }

  if (!images.length) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center bg-[#f0ebe4] text-sm text-[#71655e]">
        Image unavailable
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[5rem_minmax(0,1fr)]">
      {images.length > 1 && (
        <div
          className="order-2 flex gap-2 overflow-x-auto pb-1 lg:order-1 lg:max-h-[42rem] lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:pb-0"
          role="group"
          aria-label="Product image thumbnails"
        >
          {images.map((image, index) => (
            <button
              key={`${image}-thumbnail-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View image ${index + 1} of ${images.length}`}
              aria-pressed={activeIndex === index}
              className={`relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-[#f0ebe4] transition ${
                activeIndex === index
                  ? "ring-2 ring-inset ring-[#6B2D38]"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              <Image
                src={image}
                alt=""
                fill
                unoptimized
                sizes="64px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}

      <div
        className={`group relative order-1 aspect-[4/5] touch-pan-y overflow-hidden bg-[#f0ebe4] ${
          images.length > 1 ? "lg:order-2" : "lg:col-span-2"
        }`}
        role="region"
        aria-label={`${productName} product images`}
        aria-roledescription="carousel"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { pointerStartX.current = null; }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${images[activeIndex]}-${activeIndex}`}
            className="absolute inset-0"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            role="group"
            aria-roledescription="slide"
            aria-label={`${activeIndex + 1} of ${images.length}`}
          >
            <Image
              src={images[activeIndex]}
              alt={`${productName}, image ${activeIndex + 1}`}
              fill
              unoptimized
              draggable={false}
              priority={activeIndex === 0}
              sizes="(max-width: 1023px) 100vw, 45vw"
              className="pointer-events-none select-none object-cover"
            />
          </motion.div>
        </AnimatePresence>

        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((current) => Math.max(0, current - 1))}
              className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#FAF7F2]/95 text-[#2C2520] shadow-sm transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              disabled={activeIndex === images.length - 1}
              onClick={() => setActiveIndex((current) => Math.min(images.length - 1, current + 1))}
              className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#FAF7F2]/95 text-[#2C2520] shadow-sm transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
            <span className="absolute right-3 top-3 z-10 rounded-full bg-[#FAF7F2]/95 px-3 py-1 text-[11px] font-medium tracking-wider text-[#2C2520] shadow-sm">
              {String(activeIndex + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
