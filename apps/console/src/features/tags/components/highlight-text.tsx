import type { ReactElement } from "react";

interface HighlightTextProps {
  text: string;
  keyword: string;
}

/**
 * 纯 React 文本切片关键词高亮组件，严禁使用 dangerouslySetInnerHTML。
 */
export function HighlightText({ text, keyword }: HighlightTextProps): ReactElement {
  const normalized = keyword.trim();
  if (!normalized || !text) return <>{text}</>;

  const lowerText = text.toLowerCase();
  const lowerKey = normalized.toLowerCase();
  const parts: Array<{ content: string; matched: boolean; offset: number }> = [];
  let cursor = 0;

  while (cursor < text.length) {
    const matchIndex = lowerText.indexOf(lowerKey, cursor);
    if (matchIndex === -1) {
      parts.push({ content: text.slice(cursor), matched: false, offset: cursor });
      break;
    }
    if (matchIndex > cursor) {
      parts.push({ content: text.slice(cursor, matchIndex), matched: false, offset: cursor });
    }
    parts.push({
      content: text.slice(matchIndex, matchIndex + normalized.length),
      matched: true,
      offset: matchIndex,
    });
    cursor = matchIndex + normalized.length;
  }

  return (
    <>
      {parts.map((part) =>
        part.matched ? (
          <mark
            key={part.offset}
            className="rounded-xs bg-[var(--ant-color-primary-bg)] px-0.5 font-medium text-[var(--ant-color-primary)]"
          >
            {part.content}
          </mark>
        ) : (
          <span key={part.offset}>{part.content}</span>
        ),
      )}
    </>
  );
}
