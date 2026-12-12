import type { ReactElement } from "react";
import { CoverImage } from "./cover-image";

const washes = [
  "from-warning-soft via-primary-soft to-primary/45 text-primary",
  "from-surface-subtle via-success-soft to-success/50 text-success",
  "from-primary-soft via-warning-soft to-warning/40 text-warning",
  "from-surface-subtle via-secondary to-muted-foreground/55 text-muted-foreground",
] as const;

interface AlbumCoverProps {
  src?: string | null | undefined;
  variant?: number;
  className: string;
}

/** 缺图时以同一组主题色绘制远山、拱廊或湖面。仍由 CoverImage 校验媒体地址并处理加载失败。 */
export function AlbumCover({ src, variant = 0, className }: AlbumCoverProps): ReactElement {
  const scene = Math.abs(variant) % washes.length;
  const sunX = scene === 1 ? 270 : 338;
  return (
    <CoverImage
      src={src}
      className={className}
      fallback={
        <svg
          aria-hidden="true"
          viewBox="0 0 480 240"
          preserveAspectRatio="xMidYMid slice"
          className={`absolute inset-0 size-full bg-linear-to-br fill-current ${washes[scene]}`}
        >
          <circle cx={sunX} cy="92" r="67" opacity=".09" />
          <circle cx={sunX} cy="92" r="52" opacity=".14" />
          <circle cx={sunX} cy="92" r="36" className="fill-media-scrim-foreground" opacity=".88" />
          <path d="M0 97Q78 54 166 124T362 123T480 88V240H0Z" opacity=".2" />
          <path d="M0 179Q137 82 226 135T480 106V240H0Z" opacity=".35" />
          {scene === 1 ? (
            <>
              <path d="M0 159L150 73L309 180L440 56L480 100V240H0Z" opacity=".55" />
              <path
                d="M0 180L150 73L113 112L151 102L86 170ZM440 56L393 149L414 140L367 204L317 187Z"
                opacity=".55"
              />
              <path d="M0 98L81 129L129 171L209 183L329 167L427 121L480 115V240H0Z" opacity=".7" />
            </>
          ) : scene === 2 ? (
            <path
              d="M-18 240V116a67 67 0 0 1 134 0V240m34 0V116a67 67 0 0 1 134 0V240m34 0V116a67 67 0 0 1 134 0V240"
              fill="none"
              stroke="currentColor"
              strokeWidth="30"
              opacity=".65"
            />
          ) : (
            <>
              <path d="M0 87Q122 78 237 153T480 128V240H0Z" opacity=".55" />
              <path d="M0 215C132 184 241 201 298 147S438 135 480 86V240H0Z" opacity=".68" />
              <path d="M0 211Q95 167 174 200T480 152V240H0Z" opacity=".82" />
            </>
          )}
          {scene !== 2 && (
            <path
              d="M197 74q8 0 13 6q3-9 12-12m-53 25q5 0 9 4q2-6 9-8m43-32q5 0 8 4q3-6 10-7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          )}
        </svg>
      }
    />
  );
}
