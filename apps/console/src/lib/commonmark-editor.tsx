import { CommonMark } from "@student-union/domain";
import { Button, FieldError, Tabs, TabsList, TabsTab } from "@student-union/ui";
import { Bold, Heading2, Link as LinkIcon, List } from "lucide-react";
import { type ReactElement, useState } from "react";
import type { CommonMarkEditorProps } from "./commonmark/editor-props";
import { useSourceEditor } from "./commonmark/use-source-editor";

const commands = [
  { value: "heading", label: "插入二级标题", icon: Heading2 },
  { value: "bold", label: "插入加粗", icon: Bold },
  { value: "list", label: "插入列表", icon: List },
  { value: "link", label: "插入 HTTPS 链接", icon: LinkIcon },
] as const;

export function CommonMarkEditor(props: CommonMarkEditorProps): ReactElement {
  const { id, label, value, error } = props;
  const { host, insert } = useSourceEditor(props);
  const [tab, setTab] = useState("source");
  const tabClass =
    "min-h-11 rounded-md px-4 text-sm data-active:bg-accent data-active:font-medium data-active:text-accent-foreground";
  return (
    <div className="grid min-w-0 gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(String(value))}
        className="min-w-0 rounded-lg border border-input bg-card [&_section]:border-border"
      >
        <TabsList
          aria-label={`${label}视图`}
          className="flex gap-2 border-b border-border p-1 md:hidden"
        >
          <TabsTab
            value="source"
            id={`${id}-source-tab`}
            aria-controls={`${id}-source`}
            className={tabClass}
          >
            源码
          </TabsTab>
          <TabsTab
            value="preview"
            id={`${id}-preview-tab`}
            aria-controls={`${id}-preview`}
            className={tabClass}
          >
            预览
          </TabsTab>
        </TabsList>
        <div className="grid min-w-0 md:grid-cols-2 md:divide-x md:divide-border">
          <section
            id={`${id}-source`}
            aria-label="CommonMark 源码"
            className={`min-w-0 ${tab === "source" ? "block" : "hidden md:block"}`}
          >
            <div className="flex min-h-10 items-center justify-between gap-2 border-b border-border bg-muted/40 px-2">
              <span className="hidden text-xs font-medium text-muted-foreground md:inline">
                CommonMark 源码
              </span>
              <div className="flex gap-2 md:gap-1">
                {commands.map(({ value, label, icon: Icon }) => (
                  <Button
                    key={value}
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 md:size-8"
                    aria-label={label}
                    title={label}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insert(value)}
                  >
                    <Icon aria-hidden="true" size={16} />
                  </Button>
                ))}
              </div>
            </div>
            <div
              ref={host}
              className="min-w-0 bg-background text-foreground [&_.cm-content]:min-h-64! [&_.cm-content]:px-3! [&_.cm-content]:caret-foreground! [&_.cm-cursor]:border-foreground! [&_.cm-editor]:rounded-b-lg [&_.cm-focused]:outline-ring! [&_.cm-scroller]:max-h-[65dvh] [&_.cm-scroller]:font-mono! [&_.cm-scroller]:text-base md:[&_.cm-scroller]:text-sm"
            />
          </section>
          <section
            id={`${id}-preview`}
            aria-label="实时预览"
            className={`min-w-0 ${tab === "preview" ? "block" : "hidden md:block"}`}
          >
            <h3 className="flex min-h-10 items-center border-b border-border bg-muted/40 px-3 text-xs font-medium text-muted-foreground">
              实时预览
            </h3>
            <div className="max-h-[65dvh] min-h-64 space-y-3 overflow-auto p-3 wrap-anywhere text-[15px] leading-relaxed [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:border-s-2 [&_blockquote]:border-border [&_blockquote]:ps-3 [&_h2]:font-semibold [&_h3]:font-semibold [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:list-decimal [&_ol]:ps-5 [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:border-border [&_td]:p-1.5 [&_th]:border [&_th]:border-border [&_th]:p-1.5 [&_ul]:list-disc [&_ul]:ps-5">
              <CommonMark>{value}</CommonMark>
            </div>
          </section>
        </div>
      </Tabs>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        预览会忽略原生 HTML，仅允许 HTTPS 外链。
      </p>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}
