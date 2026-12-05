import {
  BoldOutlined,
  FontSizeOutlined,
  LinkOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { CommonMark } from "@student-union/domain";
import { Button, Card, Form, Space, Tabs, Tooltip, Typography } from "antd";
import { type ReactElement, useState } from "react";
import type { CommonMarkEditorProps } from "./commonmark/editor-props";
import { useSourceEditor } from "./commonmark/use-source-editor";

const commands = [
  { value: "heading", label: "插入二级标题", icon: FontSizeOutlined },
  { value: "bold", label: "插入加粗", icon: BoldOutlined },
  { value: "list", label: "插入列表", icon: UnorderedListOutlined },
  { value: "link", label: "插入 HTTPS 链接", icon: LinkOutlined },
] as const;

const viewTabs = [
  { key: "source", label: "源码" },
  { key: "preview", label: "预览" },
];

export function CommonMarkEditor(props: CommonMarkEditorProps): ReactElement {
  const { id, label, value, error } = props;
  const { host, insert } = useSourceEditor(props);
  const [tab, setTab] = useState("source");

  return (
    <Form.Item
      layout="vertical"
      label={label}
      className="mb-0! min-w-0"
      validateStatus={error ? "error" : ""}
      {...(error ? { help: <span id={`${id}-error`}>{error}</span> } : {})}
      extra={<span id={`${id}-hint`}>预览会忽略原生 HTML，仅允许 HTTPS 外链。</span>}
    >
      <Card size="small" className="min-w-0 overflow-hidden" styles={{ body: { padding: 0 } }}>
        <div className="border-b border-[var(--ant-color-border-secondary)] px-3 md:hidden">
          <Tabs
            size="small"
            activeKey={tab}
            onChange={setTab}
            items={viewTabs}
            aria-label={`${label}视图`}
            className="mb-0! [&_.ant-tabs-nav]:mb-0!"
          />
        </div>
        <div className="grid min-w-0 md:grid-cols-2 md:divide-x md:divide-[var(--ant-color-border-secondary)]">
          <section
            id={`${id}-source`}
            aria-label="CommonMark 源码"
            className={`min-w-0 ${tab === "source" ? "block" : "hidden md:block"}`}
          >
            <div className="flex min-h-10 items-center justify-between gap-2 border-b border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-quaternary)] px-2">
              <Typography.Text type="secondary" className="hidden text-xs font-medium md:inline">
                CommonMark 源码
              </Typography.Text>
              <Space size={4}>
                {commands.map(({ value: commandValue, label: commandLabel, icon: Icon }) => (
                  <Tooltip key={commandValue} title={commandLabel}>
                    <Button
                      htmlType="button"
                      type="text"
                      size="small"
                      icon={<Icon aria-hidden="true" />}
                      aria-label={commandLabel}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insert(commandValue)}
                    />
                  </Tooltip>
                ))}
              </Space>
            </div>
            <div
              ref={host}
              className="min-w-0 bg-[var(--ant-color-bg-container)] text-[var(--ant-color-text)] [&_.cm-content]:min-h-64! [&_.cm-content]:px-3! [&_.cm-content]:caret-[var(--ant-color-text)]! [&_.cm-cursor]:border-[var(--ant-color-text)]! [&_.cm-editor]:rounded-b-lg [&_.cm-focused]:outline-[var(--ant-color-primary)]! [&_.cm-scroller]:max-h-[65dvh] [&_.cm-scroller]:font-mono! [&_.cm-scroller]:text-base md:[&_.cm-scroller]:text-sm"
            />
          </section>
          <section
            id={`${id}-preview`}
            aria-label="实时预览"
            className={`min-w-0 ${tab === "preview" ? "block" : "hidden md:block"}`}
          >
            <h3 className="m-0 flex min-h-10 items-center border-b border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-quaternary)] px-3 text-xs font-medium text-[var(--ant-color-text-secondary)]">
              实时预览
            </h3>
            <div className="max-h-[65dvh] min-h-64 space-y-3 overflow-auto p-3 wrap-anywhere text-[15px] leading-relaxed [&_:not(pre)>code]:rounded [&_:not(pre)>code]:border [&_:not(pre)>code]:border-[var(--ant-color-border-secondary)] [&_:not(pre)>code]:bg-[var(--ant-color-fill-tertiary)] [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.875em] [&_a]:text-[var(--ant-color-link)] [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:border-s-2 [&_blockquote]:border-[var(--ant-color-border)] [&_blockquote]:ps-3 [&_h2]:font-semibold [&_h3]:font-semibold [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:list-decimal [&_ol]:ps-5 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-[var(--ant-color-fill-tertiary)] [&_pre]:p-3 [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:border-[var(--ant-color-border)] [&_td]:p-1.5 [&_th]:border [&_th]:border-[var(--ant-color-border)] [&_th]:p-1.5 [&_ul]:list-disc [&_ul]:ps-5">
              <CommonMark>{value}</CommonMark>
            </div>
          </section>
        </div>
      </Card>
    </Form.Item>
  );
}
