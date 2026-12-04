import type { ReactElement } from "react";
import Lightbox, { type Slide } from "yet-another-react-lightbox";
import Video from "yet-another-react-lightbox/plugins/video";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import type { GalleryItem } from "./gallery-items";

interface GalleryLightboxProps {
  items: readonly GalleryItem[];
  title: string;
  index: number;
  onClose: () => void;
  onView: (index: number) => void;
}

export default function GalleryLightbox({
  items,
  title,
  index,
  onView,
  onClose,
}: GalleryLightboxProps): ReactElement {
  const slides: Slide[] = items.map((item, i) =>
    item.video
      ? {
          type: "video",
          // 公开投影不含 MIME，留空让浏览器根据媒体响应选择解码器。
          sources: [{ src: item.src, type: "" }],
          ...(item.thumbnail && { poster: item.thumbnail }),
        }
      : { src: item.src, alt: `${title} · 第 ${i + 1} 张图片` },
  );
  return (
    <Lightbox
      open
      close={onClose}
      index={index}
      slides={slides}
      plugins={[Video, Zoom]}
      carousel={{ finite: true }}
      on={{ view: ({ index: nextIndex }) => onView(nextIndex) }}
      labels={{
        Lightbox: "全屏媒体预览",
        "Photo gallery": title,
        Carousel: "媒体画廊",
        Slide: "媒体项",
        "{index} of {total}": "第 {index} 项，共 {total} 项",
        Close: "关闭全屏预览",
        Next: "下一项",
        Previous: "上一项",
        "Zoom in": "放大",
        "Zoom out": "缩小",
      }}
    />
  );
}
