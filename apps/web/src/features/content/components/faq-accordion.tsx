import type { components } from "@student-union/api-client";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@student-union/ui";
import { getRouteApi, useRouter, useRouterState } from "@tanstack/react-router";
import { Link2 } from "lucide-react";
import { type ReactElement, useEffect, useRef } from "react";
import { toast } from "sonner";
import { ArticleBody } from "../../../lib/article-body";

const route = getRouteApi("/discover");

export function FaqAccordion({
  items,
}: {
  items: readonly components["schemas"]["FaqView"][];
}): ReactElement {
  const router = useRouter();
  const navigate = route.useNavigate();
  const hash = useRouterState({ select: (state) => state.location.hash });
  const active = items.find((item) => item.id && `faq-${item.id}` === hash)?.id;
  const initialId = useRef(active);
  useEffect(() => {
    // 只有直达分享链接需要在异步列表挂载后补滚动。手动开合时保留手指下的原位置。
    if (initialId.current)
      document.getElementById(`faq-${initialId.current}`)?.scrollIntoView?.({ block: "start" });
  }, []);
  async function copy(id: string): Promise<void> {
    const target = router.buildLocation({
      to: "/discover",
      search: { tab: "faqs" },
      hash: `faq-${id}`,
    });
    try {
      await navigator.clipboard.writeText(new URL(target.href, window.location.origin).href);
      toast.success("已复制问答链接");
    } catch {
      toast.error("无法复制，请复制地址栏中的链接");
    }
  }
  return (
    <Accordion<string>
      value={active ? [active] : []}
      onValueChange={(ids) => {
        void navigate({
          search: true,
          hash: ids[0] ? `faq-${ids[0]}` : "",
          replace: true,
          resetScroll: false,
          hashScrollIntoView: false,
        });
      }}
      className="grid min-w-0 gap-2.5"
    >
      {items.map(
        (item) =>
          item.id && (
            <AccordionItem
              value={item.id}
              key={item.id}
              id={`faq-${item.id}`}
              className="min-w-0 scroll-mt-[calc(var(--header-height)+0.75rem)] rounded-2xl border-0 bg-surface-subtle"
            >
              <AccordionHeader>
                <AccordionTrigger className="min-h-14 rounded-2xl px-4 py-3 text-[15px] leading-relaxed hover:bg-muted aria-expanded:text-primary motion-safe:transition-colors">
                  <span className="wrap-anywhere">{item.question}</span>
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionPanel className="h-(--accordion-panel-height) overflow-hidden motion-safe:transition-[height,opacity] motion-safe:duration-200 motion-safe:ease-out data-ending-style:h-0 data-starting-style:h-0 data-ending-style:opacity-0 data-starting-style:opacity-0">
                <div className="mx-4 grid min-w-0 justify-items-start gap-3 border-t border-border/60 pt-3 pb-4">
                  {item.answer && <ArticleBody>{item.answer}</ArticleBody>}
                  <button
                    type="button"
                    onClick={() => item.id && void copy(item.id)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-medium text-primary hover:bg-muted active:bg-accent motion-safe:transition-transform motion-safe:active:scale-[0.98]"
                  >
                    <Link2 size={16} aria-hidden />
                    复制分享链接
                  </button>
                </div>
              </AccordionPanel>
            </AccordionItem>
          ),
      )}
    </Accordion>
  );
}
