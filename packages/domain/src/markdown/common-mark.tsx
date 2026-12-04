import type { ReactElement } from "react";
import Markdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import type { CommonMarkProps } from "./common-mark-props";
import { httpsUrl } from "./https-url";

/** 渲染受控 CommonMark 与 GFM 表格等排版；原生 HTML 被丢弃，链接与图片共用 HTTPS 白名单。 */
export function CommonMark({ children }: CommonMarkProps): ReactElement {
  return (
    <Markdown
      skipHtml
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeSanitize]}
      urlTransform={httpsUrl}
      components={{
        a({ node, href, title, children: label }) {
          const start = node?.position?.start.offset;
          // 保留标准 CommonMark 的显式、引用和尖括号链接；裸网址在后端契约中是普通文字。
          if (!href || start === undefined || (children[start] !== "[" && children[start] !== "<"))
            return <>{label}</>;
          return (
            <a href={href} title={title} rel="noopener noreferrer">
              {label}
            </a>
          );
        },
        img({ src, alt, title }) {
          if (!src) return <>{alt}</>;
          return <img src={src} alt={alt ?? ""} title={title} loading="lazy" />;
        },
      }}
    >
      {children}
    </Markdown>
  );
}
