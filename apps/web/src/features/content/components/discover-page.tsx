import { Tabs, TabsList, TabsPanel, TabsTab } from "@student-union/ui";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { discoverTabs } from "../schemas/discover";
import { Announcements } from "./announcements";
import { Entertainments } from "./entertainments";
import { Faqs } from "./faqs";

const route = getRouteApi("/discover");
const labels = { announcements: "公告", entertainments: "娱乐", faqs: "常见问答" } as const;

export function DiscoverPage(): ReactElement {
  const { tab } = route.useSearch();
  const navigate = route.useNavigate();
  return (
    <section className="grid gap-4">
      <h1 className="text-xl font-semibold tracking-tight md:text-2xl">发现</h1>
      <Tabs
        value={tab}
        onValueChange={(value) => {
          const next = discoverTabs.safeParse(value);
          if (next.success) void navigate({ search: { tab: next.data } });
        }}
      >
        <TabsList
          aria-label="发现频道"
          className="mb-4 grid grid-cols-3 gap-2 rounded-xl bg-muted p-1 sm:max-w-md"
        >
          {discoverTabs.options.map((key) => (
            <TabsTab
              key={key}
              value={key}
              className="min-h-11 rounded-lg text-sm text-muted-foreground transition-colors data-active:bg-card data-active:font-semibold data-active:text-primary active:bg-accent"
            >
              {labels[key]}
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
