import { Tabs, TabsList, TabsPanel, TabsTab } from "@student-union/ui";
import { getRouteApi } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { type ReactElement, useId } from "react";
import { snappySpring } from "../../../lib/motion";
import { discoverTabs } from "../schemas/discover";
import { Announcements } from "./announcements";
import { Entertainments } from "./entertainments";
import { Faqs } from "./faqs";

const route = getRouteApi("/discover");
const labels = { announcements: "公告", entertainments: "娱乐", faqs: "常见问答" } as const;

export function DiscoverPage(): ReactElement {
  const { tab } = route.useSearch();
  const navigate = route.useNavigate();
  const selection = useId();
  const reducedMotion = useReducedMotion();
  return (
    <section className="grid min-w-0 gap-4">
      <h1 className="text-xl font-semibold tracking-tight md:text-2xl">发现</h1>
      <Tabs
        className="min-w-0"
        value={tab}
        onValueChange={(value) => {
          const next = discoverTabs.safeParse(value);
          if (next.success) void navigate({ search: { tab: next.data } });
        }}
      >
        <TabsList
          aria-label="发现频道"
          className="mb-5 grid w-full grid-cols-3 gap-2 rounded-full bg-muted sm:max-w-md"
        >
          {discoverTabs.options.map((key) => (
            <TabsTab
              key={key}
              value={key}
              className="relative rounded-full px-1 data-active:bg-transparent data-active:font-semibold data-active:text-primary data-active:shadow-none data-active:ring-0 motion-safe:transition-colors"
            >
              {tab === key && (
                <motion.span
                  aria-hidden
                  {...(!reducedMotion && { layoutId: selection, transition: snappySpring })}
                  className="pointer-events-none absolute inset-0 rounded-full bg-surface-elevated shadow-card ring-1 ring-inset ring-highlight"
                />
              )}
              <span className="relative">{labels[key]}</span>
            </TabsTab>
          ))}
        </TabsList>
        <TabsPanel value="announcements">{tab === "announcements" && <Announcements />}</TabsPanel>
        <TabsPanel value="entertainments">
          {tab === "entertainments" && <Entertainments />}
        </TabsPanel>
        <TabsPanel value="faqs">{tab === "faqs" && <Faqs />}</TabsPanel>
      </Tabs>
    </section>
  );
}
