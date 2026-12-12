import { ChevronLeft, ChevronRight } from "lucide-react";
import { lazy, type ReactElement, Suspense, useRef, useState } from "react";
import { galleryItems, type MediaGalleryProps } from "./media/gallery-items";
import { GalleryPreview } from "./media/gallery-preview";

const GalleryLightbox = lazy(() => import("./media/gallery-lightbox"));

const arrowClass =
  "pointer-events-auto grid size-11 place-items-center rounded-full text-media-scrim-foreground disabled:invisible motion-safe:transition-transform motion-safe:active:scale-95";
const iconClass = "size-8 rounded-full bg-media-scrim/60 p-1.5 backdrop-blur-lg";
const indicatorLimit = 5;

// 占位与画廊共用宽高约束，切换加载状态时保持下方资料的位置。
export const gallerySize = "aspect-[4/5] w-full sm:max-h-[min(60dvh,40rem)]";

export function MediaGallery({
  media,
  title,
  access,
  className = "rounded-2xl",
}: MediaGalleryProps): ReactElement | null {
  const items = galleryItems(media, access);
  const [slide, setSlide] = useState(0);
  const [fullScreenIndex, setFullScreenIndex] = useState<number | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  if (!items.length) return null;
  const active = Math.max(0, Math.min(slide, items.length - 1));
  const firstDot = Math.max(0, Math.min(active - 2, items.length - indicatorLimit));

  function scrollToSlide(index: number): void {
    const element = viewport.current;
    if (element) element.scrollTo({ left: element.clientWidth * index });
  }

  return (
    <section
      aria-label={`${title}媒体画廊`}
      className={`relative overflow-hidden bg-muted ${className}`}
    >
      <div
        ref={viewport}
        onScroll={(event) => {
          const { clientWidth, scrollLeft } = event.currentTarget;
          if (clientWidth > 0) setSlide(Math.round(scrollLeft / clientWidth));
        }}
        className={`scrollbar-none flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth ${gallerySize}`}
      >
        {items.map((item, i) => (
          <GalleryPreview
            key={`${i}-${item.src}`}
            item={item}
            label={`全屏查看第 ${i + 1} 项${item.video ? "视频" : "图片"}`}
            onOpen={() => setFullScreenIndex(i)}
          />
        ))}
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/5 bg-linear-to-t from-media-scrim/25 to-transparent"
      />
      {items.length > 1 && (
        <>
          <div className="pointer-events-none absolute inset-x-1.5 top-1/2 flex -translate-y-1/2 justify-between">
            <button
              type="button"
              aria-label="上一项媒体"
              disabled={active === 0}
              onClick={() => scrollToSlide(active - 1)}
              className={arrowClass}
            >
              <ChevronLeft aria-hidden className={iconClass} />
            </button>
            <button
              type="button"
              aria-label="下一项媒体"
              disabled={active >= items.length - 1}
              onClick={() => scrollToSlide(active + 1)}
              className={arrowClass}
            >
              <ChevronRight aria-hidden className={iconClass} />
            </button>
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-media-scrim/40 px-2 py-1.5 backdrop-blur-md"
          >
            {items.slice(firstDot, firstDot + indicatorLimit).map((item, offset) => (
              <span
                key={`${firstDot + offset}-${item.src}`}
                className={`h-1.5 rounded-full bg-media-scrim-foreground motion-safe:transition-[width,opacity] ${firstDot + offset === active ? "w-4" : "w-1.5 opacity-60"}`}
              />
            ))}
          </div>
        </>
      )}
      <span
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-media-scrim/65 px-3 py-1.5 text-xs font-medium tabular-nums text-media-scrim-foreground backdrop-blur-lg"
      >
        {active + 1} / {items.length}
      </span>
      {fullScreenIndex !== null && (
        <Suspense
          fallback={
            <span
              role="status"
              className="absolute top-3 left-3 rounded-full bg-glass px-3 py-2 text-xs backdrop-blur-md"
            >
              正在打开预览…
            </span>
          }
        >
          <GalleryLightbox
            title={title}
            items={items}
            index={fullScreenIndex}
            onView={setFullScreenIndex}
            onClose={() => {
              scrollToSlide(fullScreenIndex);
              setFullScreenIndex(null);
            }}
          />
        </Suspense>
      )}
    </section>
  );
}
