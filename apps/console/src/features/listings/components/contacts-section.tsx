import { MessageOutlined } from "@ant-design/icons";
import { Form, Switch, Tag, Typography } from "antd";
import { type ReactElement, useId } from "react";
import { errorText } from "../../../lib/forms/field-errors";
import { RepeatableItemCard } from "../../../lib/forms/repeatable-item-card";
import { RepeatableSection } from "../../../lib/forms/repeatable-section";
import { channelLabels, channelPlaceholders, channels } from "../schemas/profile";
import { moveListingRow, nextListingRowOrder } from "./listing-row-order";
import type { ListingForm } from "./use-listing-form";

const channelOptions = channels.options.map((value) => ({
  value,
  label: channelLabels[value],
}));

function ContactAvailabilityControl({
  checked,
  errors,
  onBlur,
  onChange,
}: {
  checked: boolean;
  errors: readonly unknown[];
  onBlur: () => void;
  onChange: (available: boolean) => void;
}): ReactElement {
  const id = useId();
  const issue = errorText(errors);
  return (
    <Form.Item
      layout="vertical"
      label="展示状态"
      className="mb-0!"
      validateStatus={issue ? "error" : ""}
      {...(issue ? { help: <span id={`${id}-error`}>{issue}</span> } : {})}
      extra={
        <span id={`${id}-hint`}>
          {checked ? "前台可点击跳转" : "停用时自动清空外链，前台置灰显示"}
        </span>
      }
    >
      <div className="flex h-8 items-center justify-between gap-3 rounded-md border border-[var(--ant-color-border)] px-3">
        <label htmlFor={id} className="cursor-pointer text-sm">
          入口可用
        </label>
        <Switch
          id={id}
          checked={checked}
          onChange={(next) => {
            onChange(next);
            onBlur();
          }}
          aria-invalid={Boolean(issue)}
          aria-describedby={issue ? `${id}-hint ${id}-error` : `${id}-hint`}
        />
      </div>
    </Form.Item>
  );
}

export function ContactsSection({ form }: { form: ListingForm }): ReactElement {
  return (
    <form.Field name="contacts" mode="array">
      {(array) => (
        <RepeatableSection
          title="公开联系方式"
          description="仅填写经审核可公开的渠道跳转入口；开启“入口可用”时须填写 HTTPS 链接，停用则在前台显示为暂不可用。"
          icon={<MessageOutlined aria-hidden="true" />}
          count={array.state.value.length}
          addLabel="添加联系入口"
          emptyText="尚未配置公开联系入口。"
          onAdd={() =>
            array.pushValue({
              key: crypto.randomUUID(),
              channel: "TELEGRAM",
              displayLabel: "",
              externalUrl: "",
              available: true,
              sortOrder: nextListingRowOrder(form.state.values.contacts),
            })
          }
        >
          {array.state.value.map((item, i) => (
            <form.Subscribe key={item.key} selector={(s) => s.values.contacts[i]}>
              {(current) => {
                const entry = current ?? item;
                return (
                  <RepeatableItemCard
                    index={i}
                    summary={
                      entry.displayLabel.trim() || (
                        <Typography.Text type="secondary" className="font-normal">
                          未命名入口
                        </Typography.Text>
                      )
                    }
                    badges={
                      <>
                        <Tag variant="filled" className="m-0!">
                          {channelLabels[entry.channel]}
                        </Tag>
                        <Tag
                          variant="filled"
                          color={entry.available ? "success" : "default"}
                          className="m-0!"
                        >
                          {entry.available ? "可用" : "已停用"}
                        </Tag>
                      </>
                    }
                    removeLabel="移除入口"
                    onRemove={() => array.removeValue(i)}
                    canMoveUp={i > 0}
                    canMoveDown={i < array.state.value.length - 1}
                    onMoveUp={() => moveListingRow(array, i, i - 1)}
                    onMoveDown={() => moveListingRow(array, i, i + 1)}
                  >
                    <div className="grid gap-3 sm:grid-cols-3">
                      <form.AppField name={`contacts[${i}].channel`}>
                        {(f) => <f.SelectControl label="渠道" options={channelOptions} />}
                      </form.AppField>
                      <form.AppField name={`contacts[${i}].displayLabel`}>
                        {(f) => (
                          <f.TextControl
                            label="入口名称"
                            placeholder="例如：官方预约号 / 客服频道"
                          />
                        )}
                      </form.AppField>
                      <form.AppField name={`contacts[${i}].sortOrder`}>
                        {(f) => <f.TextControl label="排序" type="number" placeholder="0" />}
                      </form.AppField>
                      <form.AppField name={`contacts[${i}].externalUrl`}>
                        {(f) => (
                          <f.TextControl
                            className="sm:col-span-2"
                            label="公开链接"
                            type="url"
                            disabled={!entry.available}
                            placeholder={
                              entry.available
                                ? channelPlaceholders[entry.channel]
                                : "已停用：开启“入口可用”后填写 HTTPS 链接"
                            }
                            hint={
                              entry.available
                                ? "须为可公开访问的 https:// 链接"
                                : "当前入口处于停用状态，不会保存外链"
                            }
                          />
                        )}
                      </form.AppField>
                      <form.Field name={`contacts[${i}].available`}>
                        {(f) => (
                          <ContactAvailabilityControl
                            checked={f.state.value}
                            errors={f.state.meta.errors}
                            onBlur={f.handleBlur}
                            onChange={(available) => {
                              f.handleChange(available);
                              // 后端契约要求停用入口不能附带公开外链，关闭开关时同步清空以避免提交被拦。
                              if (!available) form.setFieldValue(`contacts[${i}].externalUrl`, "");
                            }}
                          />
                        )}
                      </form.Field>
                    </div>
                  </RepeatableItemCard>
                );
              }}
            </form.Subscribe>
          ))}
        </RepeatableSection>
      )}
    </form.Field>
  );
}
