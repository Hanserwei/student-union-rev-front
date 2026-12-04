import type { components } from "@student-union/api-client";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@student-union/ui";
import { getRouteApi, useRouter, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Link2 } from "lucide-react";
import { type ReactElement, useEffect } from "react";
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
  useEffect(() => {
    // 直达分享链接时路由先完成导航，需等问答内容挂载后再滚动至目标。
    if (active) document.getElementById(`faq-${active}`)?.scrollIntoView?.({ block: "start" });
  }, [active]);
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
      className="grid gap-2"
    >
      {items.map(
        (item) =>
          item.id && (
            <AccordionItem
              value={item.id}
              key={item.id}
              id={`faq-${item.id}`}
              className="scroll-mt-[calc(4rem+env(safe-area-inset-top))] rounded-xl border border-border bg-card"
            >
              <AccordionHeader>
                <AccordionTrigger className="group flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-start text-sm font-semibold active:bg-accent">
                  <span className="wrap-anywhere">{item.question}</span>
                  <ChevronDown
                    size={16}
                    aria-hidden
                    className="shrink-0 transition-transform group-aria-expanded:rotate-180"
                  />
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionPanel className="space-y-2 px-4 pb-2">
                {item.answer && <ArticleBody>{item.answer}</ArticleBody>}
                <button
                  type="button"
                  onClick={() => item.id && void copy(item.id)}
                  className="inline-flex min-h-11 items-center gap-2 text-sm text-primary"
                >
                  <Link2 size={16} aria-hidden />
                  复制分享链接
                </button>
              </AccordionPanel>
            </AccordionItem>
          ),
      )}
    </Accordion>
  );
}
