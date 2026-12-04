import { ChevronLeft, ChevronRight } from "lucide-react";
import { lazy, type ReactElement, Suspense, useRef, useState } from "react";
import { galleryItems, type MediaGalleryProps } from "./media/gallery-items";
import { GalleryPreview } from "./media/gallery-preview";

const GalleryLightbox = lazy(() => import("./media/gallery-lightbox"));

export function MediaGallery({
  media,
  title,
  access,
  className = "rounded-xl",
}: MediaGalleryProps): ReactElement | null {
  const items = galleryItems(media, access);
  const [slide, setSlide] = useState(0);
  const [fullScreenIndex, setFullScreenIndex] = useState<number | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  if (!items.length) return null;
  const active = Math.min(slide, items.length - 1);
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
        className="scrollbar-none flex aspect-[4/5] md:max-h-[68dvh] snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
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
      {items.length > 1 && (
        <div className="pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between">
          <button
            type="button"
            aria-label="上一项媒体"
            disabled={active === 0}
            onClick={() => scrollToSlide(active - 1)}
            className="pointer-events-auto grid size-11 place-items-center rounded-full bg-background/85 text-foreground disabled:invisible"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="下一项媒体"
            disabled={active >= items.length - 1}
            onClick={() => scrollToSlide(active + 1)}
            className="pointer-events-auto grid size-11 place-items-center rounded-full bg-background/85 text-foreground disabled:invisible"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      )}
      <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium tabular-nums">
        {active + 1} / {items.length}
      </span>
      {fullScreenIndex !== null && (
        <Suspense
          fallback={
            <span
              role="status"
              className="absolute top-3 left-3 rounded bg-background px-2 py-1 text-xs"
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
