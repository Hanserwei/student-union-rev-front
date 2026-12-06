import { LinkOutlined } from "@ant-design/icons";
import { Col, Row, Typography } from "antd";
import type { ReactElement } from "react";
import { errorText } from "../../../lib/forms/field-errors";
import { RepeatableItemCard } from "../../../lib/forms/repeatable-item-card";
import { RepeatableSection } from "../../../lib/forms/repeatable-section";
import type { DraftForm } from "./use-draft-form";

interface Props {
  form: DraftForm;
  name: "externalLinks" | "links";
}

export function LinkedFields({ form, name }: Props): ReactElement {
  return (
    <form.Field name={name} mode="array">
      {(array) => {
        const issue = errorText(array.state.meta.errors);
        return (
          <RepeatableSection
            title="外部链接"
            description="仅支持 https:// 外链，前台将以安全新窗口打开。"
            icon={<LinkOutlined aria-hidden="true" />}
            count={array.state.value.length}
            addLabel="添加外链"
            emptyText="尚未添加外部链接。"
            onAdd={() => array.pushValue({ key: crypto.randomUUID(), label: "", url: "" })}
            error={
              issue ? (
                <Typography.Text type="danger" role="alert">
                  {issue}
                </Typography.Text>
              ) : undefined
            }
          >
            {array.state.value.map((row, i) => (
              <form.Subscribe key={row.key} selector={(s) => s.values[name][i]}>
                {(current) => {
                  const entry = current ?? row;
                  return (
                    <RepeatableItemCard
                      index={i}
                      summary={
                        entry.label.trim() || (
                          <Typography.Text type="secondary" className="font-normal">
                            未命名链接
                          </Typography.Text>
                        )
                      }
                      canMoveUp={i > 0}
                      canMoveDown={i < array.state.value.length - 1}
                      onMoveUp={() => array.swapValues(i, i - 1)}
                      onMoveDown={() => array.swapValues(i, i + 1)}
                      removeLabel={`移除链接 ${i + 1}`}
                      onRemove={() => array.removeValue(i)}
                    >
                      <Row gutter={[12, 12]}>
                        <Col xs={24} sm={8}>
                          <form.AppField name={`${name}[${i}].label`}>
                            {(f) => (
                              <f.TextControl
                                label={`链接名称 ${i + 1}`}
                                placeholder="例如：活动详情"
                              />
                            )}
                          </form.AppField>
                        </Col>
                        <Col xs={24} sm={16}>
                          <form.AppField name={`${name}[${i}].url`}>
                            {(f) => (
                              <f.TextControl
                                label={`HTTPS 链接 ${i + 1}`}
                                type="url"
                                placeholder="https://example.com/..."
                              />
                            )}
                          </form.AppField>
                        </Col>
                      </Row>
                    </RepeatableItemCard>
                  );
                }}
              </form.Subscribe>
            ))}
          </RepeatableSection>
        );
      }}
    </form.Field>
  );
}
