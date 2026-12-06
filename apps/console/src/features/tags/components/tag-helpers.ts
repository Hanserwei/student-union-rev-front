import type { Tag, TagGroup } from "../api/tags";

const SHORT_CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/**
 * 生成 4 位可读随机短码后缀，用于纯中文标签名的行内快捷添加自动编码，避免引入重型拼音库。
 */
export function createShortCodeSuffix(): string {
  const bytes = new Uint8Array(4);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = "";
  for (const value of bytes) {
    suffix += SHORT_CODE_ALPHABET[value % SHORT_CODE_ALPHABET.length] ?? "x";
  }
  return suffix;
}

/**
 * 按标签名称轻量派生默认编码：提取英文与数字转为 kebab-case，纯中文名称生成 `tag-<短码>`。
 */
export function generateTagCode(rawName: string, fallbackSuffix: string): string {
  const trimmed = rawName.trim();
  if (!trimmed) return "";
  const asciiSlug = trimmed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (asciiSlug) return asciiSlug;
  return `tag-${fallbackSuffix}`;
}

/** 汇总标签组内所有标签的档案与专区引用总数。 */
export function summarizeGroupReferences(group: TagGroup): {
  tagCount: number;
  listingCount: number;
  collectionCount: number;
} {
  const tags = group.tags ?? [];
  let listingCount = 0;
  let collectionCount = 0;
  for (const tag of tags) {
    listingCount += tag.listingCount;
    collectionCount += tag.collectionCount;
  }
  return { tagCount: tags.length, listingCount, collectionCount };
}

/** 统计单个标签的总引用数。 */
export function totalTagReferences(tag: Tag): number {
  return tag.listingCount + tag.collectionCount;
}

/**
 * 判断键盘事件来源是否处于可编辑控件内，防止全局快捷键在输入或拼音选词期间误触发。
 */
export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  const role = target.getAttribute("role");
  return role === "textbox" || role === "combobox" || role === "searchbox";
}

/** 检测当前页面是否存在打开中的 Ant Design 弹窗、抽屉或下拉浮层。 */
export function hasActiveOverlay(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.querySelector(
      ".ant-modal-wrap, .ant-drawer-open, .ant-dropdown:not(.ant-dropdown-hidden)",
    ),
  );
}
