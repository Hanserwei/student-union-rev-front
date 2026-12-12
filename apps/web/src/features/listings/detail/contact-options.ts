import type { components } from "@student-union/api-client";
import { safeHttps } from "../../../lib/links";

export interface ContactOption {
  key: string;
  label: string;
  href: string | undefined;
  disabled: boolean;
}

// 吸底入口和渠道列表共用可用性判断，避免把无效外链降级成可复制渠道。
export function contactOptions(
  contacts: readonly components["schemas"]["ContactResponse"][],
): ContactOption[] {
  return contacts
    .toSorted((a, b) => a.sortOrder - b.sortOrder)
    .flatMap((contact) => {
      const label = contact.displayLabel?.trim() || contact.channel?.trim();
      if (!label) return [];
      const href = safeHttps(contact.externalUrl);
      return [
        {
          key: `${contact.channel}-${label}-${contact.sortOrder}`,
          label,
          href,
          disabled: !contact.available || (!!contact.externalUrl && !href),
        },
      ];
    });
}
