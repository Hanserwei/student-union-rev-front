import { DollarOutlined } from "@ant-design/icons";
import { Tag, Typography } from "antd";
import type { ReactElement } from "react";
import { RepeatableItemCard } from "../../../lib/forms/repeatable-item-card";
import { RepeatableSection } from "../../../lib/forms/repeatable-section";
import { moveListingRow, nextListingRowOrder } from "./listing-row-order";
import type { ListingForm } from "./use-listing-form";

function formatPriceBadge(amount: string, currency: string): string | null {
  const value = amount.trim();
  if (!value) return null;
  const code = currency.trim().toUpperCase() || "CNY";
  return code === "CNY" ? `¥${value}` : `${code} ${value}`;
}

export function OffersSection({ form }: { form: ListingForm }): ReactElement {
  return (
    <form.Field name="offers" mode="array">
      {(array) => (
        <RepeatableSection
          title="报价档位"
          description="人民币（CNY）档位将自动参与车库起步价计算与排序；可按服务次数和时长配置多档报价。"
          icon={<DollarOutlined aria-hidden="true" />}
          count={array.state.value.length}
          addLabel="添加档位"
          emptyText="尚未配置报价档位，前台卡片与详情页将显示为“面议”。"
          onAdd={() =>
            array.pushValue({
              key: crypto.randomUUID(),
              label: "",
              priceAmount: "",
              currency: "CNY",
              serviceCount: "1",
              durationMinutes: "",
              sortOrder: nextListingRowOrder(form.state.values.offers),
            })
          }
        >
          {array.state.value.map((item, i) => (
            // mode="array" 仅订阅增删操作，条目摘要需订阅对应索引的最新子字段值。
            <form.Subscribe key={item.key} selector={(s) => s.values.offers[i]}>
              {(current) => {
                const entry = current ?? item;
                const price = formatPriceBadge(entry.priceAmount, entry.currency);
                const countText = entry.serviceCount.trim() || "1";
                const durationText = entry.durationMinutes.trim();
                return (
                  <RepeatableItemCard
                    index={i}
                    summary={
                      entry.label.trim() || (
                        <Typography.Text type="secondary" className="font-normal">
                          未命名档位
                        </Typography.Text>
                      )
                    }
                    badges={
                      <>
                        {price && (
                          <Tag variant="filled" color="processing" className="m-0! tabular-nums">
                            {price}
                          </Tag>
                        )}
                        <Tag className="m-0! tabular-nums">
                          {countText} 次{durationText ? ` · ${durationText} 分钟` : ""}
                        </Tag>
                      </>
                    }
                    removeLabel="移除档位"
                    onRemove={() => array.removeValue(i)}
                    canMoveUp={i > 0}
                    canMoveDown={i < array.state.value.length - 1}
                    onMoveUp={() => moveListingRow(array, i, i - 1)}
                    onMoveDown={() => moveListingRow(array, i, i + 1)}
                  >
                    <div className="grid gap-3 sm:grid-cols-3">
                      <form.AppField name={`offers[${i}].label`}>
                        {(f) => (
                          <f.TextControl label="档位名称" placeholder="例如：标准单次 / 双次套餐" />
                        )}
                      </form.AppField>
                      <form.AppField name={`offers[${i}].priceAmount`}>
                        {(f) => <f.TextControl label="金额" type="number" placeholder="例如 800" />}
                      </form.AppField>
                      <form.AppField name={`offers[${i}].currency`}>
                        {(f) => (
                          <f.TextControl
                            label="币种"
                            placeholder="CNY"
                            inputClassName="font-mono uppercase"
                          />
                        )}
                      </form.AppField>
                      <form.AppField name={`offers[${i}].serviceCount`}>
                        {(f) => <f.TextControl label="次数" type="number" placeholder="1" />}
                      </form.AppField>
                      <form.AppField name={`offers[${i}].durationMinutes`}>
                        {(f) => (
                          <f.TextControl
                            label="时长（分钟）"
                            type="number"
                            placeholder="选填，如 60"
                          />
                        )}
                      </form.AppField>
                      <form.AppField name={`offers[${i}].sortOrder`}>
                        {(f) => (
                          <f.TextControl
                            label="排序"
                            type="number"
                            placeholder="0"
                            hint="数字越小越靠前，也可使用右上角箭头调整"
                          />
                        )}
                      </form.AppField>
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
