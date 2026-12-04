import { Button } from "@student-union/ui";
import type { ReactElement } from "react";
import { channels, mediaTypes } from "../schemas/profile";
import type { ListingForm } from "./use-listing-form";

const section = "grid gap-3 rounded-xl border border-border bg-card p-4";
const row = "grid gap-2 border-b border-border pb-3 sm:grid-cols-2 lg:grid-cols-4";
export function RelatedFields({ form }: { form: ListingForm }): ReactElement {
  return (
    <>
      <section className={section}>
        <h2 className="font-semibold">报价档位</h2>
        <form.Field name="offers" mode="array">
          {(a) => (
            <>
              {a.state.value.map((item, i) => (
                <div className={row} key={item.key}>
                  {(
                    [
                      ["label", "档位名称"],
                      ["priceAmount", "金额"],
                      ["currency", "币种"],
                      ["serviceCount", "次数"],
                      ["durationMinutes", "时长（分钟）"],
                      ["sortOrder", "排序"],
                    ] as const
                  ).map(([key, label]) => (
                    <form.AppField key={key} name={`offers[${i}].${key}`}>
                      {(f) => (
                        <f.TextControl
                          label={label}
                          type={key === "label" || key === "currency" ? "text" : "number"}
                        />
                      )}
                    </form.AppField>
                  ))}
                  <Button type="button" variant="ghost" onClick={() => a.removeValue(i)}>
                    移除档位
                  </Button>
                </div>
              ))}
              <Button
                className="justify-self-start"
                type="button"
                variant="outline"
                onClick={() =>
                  a.pushValue({
                    key: crypto.randomUUID(),
                    label: "",
                    priceAmount: "",
                    currency: "CNY",
                    serviceCount: "1",
                    durationMinutes: "",
                    sortOrder: String(a.state.value.length),
                  })
                }
              >
                添加档位
              </Button>
            </>
          )}
        </form.Field>
      </section>
      <section className={section}>
        <h2 className="font-semibold">公开联系方式</h2>
        <form.Field name="contacts" mode="array">
          {(a) => (
            <>
              {a.state.value.map((item, i) => (
                <div className={row} key={item.key}>
                  <form.AppField name={`contacts[${i}].channel`}>
                    {(f) => (
                      <f.SelectControl
                        label="渠道"
                        options={channels.options.map((value) => ({ value, label: value }))}
                      />
                    )}
                  </form.AppField>
                  <form.AppField name={`contacts[${i}].displayLabel`}>
                    {(f) => <f.TextControl label="入口名称" />}
                  </form.AppField>
                  <form.AppField name={`contacts[${i}].externalUrl`}>
                    {(f) => <f.TextControl label="公开链接" type="url" />}
                  </form.AppField>
                  <form.AppField name={`contacts[${i}].sortOrder`}>
                    {(f) => <f.TextControl label="排序" type="number" />}
                  </form.AppField>
                  <form.AppField name={`contacts[${i}].available`}>
                    {(f) => <f.ToggleControl label="入口可用" />}
                  </form.AppField>
                  <Button type="button" variant="ghost" onClick={() => a.removeValue(i)}>
                    移除入口
                  </Button>
                </div>
              ))}
              <Button
                className="justify-self-start"
                type="button"
                variant="outline"
                onClick={() =>
                  a.pushValue({
                    key: crypto.randomUUID(),
                    channel: "TELEGRAM",
                    displayLabel: "",
                    externalUrl: "",
                    available: false,
                    sortOrder: String(a.state.value.length),
                  })
                }
              >
                添加联系入口
              </Button>
            </>
          )}
        </form.Field>
      </section>
      <section className={section}>
        <h2 className="font-semibold">公开媒体</h2>
        <form.Field name="publicMedia" mode="array">
          {(a) => (
            <>
              {a.state.value.map((item, i) => (
                <div className={row} key={item.key}>
                  <form.AppField name={`publicMedia[${i}].mediaType`}>
                    {(f) => (
                      <f.SelectControl
                        label="媒体类型"
                        options={mediaTypes.options.map((value) => ({
                          value,
                          label: value === "IMAGE" ? "图片" : "视频",
                        }))}
                      />
                    )}
                  </form.AppField>
                  <form.AppField name={`publicMedia[${i}].url`}>
                    {(f) => <f.TextControl label="媒体链接" type="url" />}
                  </form.AppField>
                  <form.AppField name={`publicMedia[${i}].thumbnailUrl`}>
                    {(f) => <f.TextControl label="缩略图链接" type="url" />}
                  </form.AppField>
                  <form.AppField name={`publicMedia[${i}].sortOrder`}>
                    {(f) => <f.TextControl label="排序" type="number" />}
                  </form.AppField>
                  <Button type="button" variant="ghost" onClick={() => a.removeValue(i)}>
                    移除媒体
                  </Button>
                </div>
              ))}
              <Button
                className="justify-self-start"
                type="button"
                variant="outline"
                onClick={() =>
                  a.pushValue({
                    key: crypto.randomUUID(),
                    mediaType: "IMAGE",
                    url: "",
                    thumbnailUrl: "",
                    sortOrder: String(a.state.value.length),
                  })
                }
              >
                添加公开媒体
              </Button>
            </>
          )}
        </form.Field>
      </section>
    </>
  );
}
