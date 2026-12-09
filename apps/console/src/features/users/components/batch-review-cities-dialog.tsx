import { LoadingOutlined } from "@ant-design/icons";
import { useStore } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Checkbox, Form, Modal, Skeleton, Typography } from "antd";
import { type ReactElement, useId } from "react";
import type { BatchOperationResult } from "../../../lib/batch";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import { cityOptions } from "../../regions";
import { batchReplaceReviewCities, type UserBatchRow } from "../api/batch";
import { type BatchReviewCitiesFormValues, batchReviewCitiesSchema } from "../schemas/batch";

/** 批量分配审核分城弹窗入参。 */
export interface BatchReviewCitiesDialogProps {
  /** 本次选中的目标会员列表。 */
  rows: readonly UserBatchRow[];
  /** 关闭弹窗回调。 */
  onClose: () => void;
  /** 批量提交完成后交由父组件收敛选择并展示结果弹窗。 */
  onCompleted: (result: BatchOperationResult) => Promise<void>;
}

const defaults: BatchReviewCitiesFormValues = {
  cityCodes: [],
  confirmedOverwrite: false,
  reason: "",
};

/**
 * 批量替换所选审核员的动态分城授权弹窗。
 * 复用已启用城市多选器，允许清空分城，提交前必须显式勾选覆盖既有分城确认并填写审计理由。
 */
export function BatchReviewCitiesDialog({
  rows,
  onClose,
  onCompleted,
}: BatchReviewCitiesDialogProps): ReactElement {
  const citiesQuery = useQuery(cityOptions());

  if (citiesQuery.isPending || citiesQuery.isError) {
    return (
      <Modal
        open
        title="批量分配审核分城"
        destroyOnHidden
        mask={{ closable: false }}
        footer={null}
        onCancel={onClose}
      >
        <div className="grid gap-3 pt-2">
          {citiesQuery.isPending ? (
            <Skeleton active paragraph={{ rows: 3 }} />
          ) : (
            <ProblemNotice error={citiesQuery.error} onRetry={() => void citiesQuery.refetch()} />
          )}
          <div className="flex justify-end">
            <Button autoInsertSpace={false} onClick={onClose}>
              取消
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  const enabledCities = citiesQuery.data.flatMap((city) =>
    city.enabled && city.code ? [{ value: city.code, label: city.name ?? city.code }] : [],
  );

  return (
    <BatchReviewCitiesForm
      rows={rows}
      cities={enabledCities}
      onClose={onClose}
      onCompleted={onCompleted}
    />
  );
}

interface BatchReviewCitiesFormProps extends BatchReviewCitiesDialogProps {
  cities: readonly { value: string; label: string }[];
}

function BatchReviewCitiesForm({
  rows,
  cities,
  onClose,
  onCompleted,
}: BatchReviewCitiesFormProps): ReactElement {
  const groupId = useId();
  const nonReviewerCount = rows.filter((row) => !row.roles?.includes("REVIEWER")).length;

  const { error, submit } = useEditorSave<BatchReviewCitiesFormValues>(async (values) => {
    const parsed = batchReviewCitiesSchema.parse(values);
    const result = await batchReplaceReviewCities(rows, parsed.cityCodes, parsed.reason);
    onClose();
    await onCompleted(result);
  });

  const form = useEditorForm({
    defaultValues: defaults,
    validators: { onSubmit: batchReviewCitiesSchema },
    onSubmit: submit,
  });

  const busy = useStore(form.store, (state) => state.isSubmitting);
  const selectedCityCount = useStore(form.store, (state) => state.values.cityCodes.length);

  return (
    <Modal
      open
      width={560}
      title="批量分配审核分城"
      destroyOnHidden
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: false }}
      footer={null}
      onCancel={() => {
        if (!busy) onClose();
      }}
    >
      <form
        noValidate
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) void form.handleSubmit();
        }}
      >
        <Typography.Paragraph type="secondary" className="mb-0!">
          将为已选的 <strong className="tabular-nums">{rows.length}</strong>{" "}
          名账号统一替换动态审核分城。取消勾选所有城市并提交，可清空所选审核员的全部动态分城。
        </Typography.Paragraph>
        {nonReviewerCount > 0 && (
          <Alert
            type="warning"
            showIcon
            title={`已选项中有 ${nonReviewerCount} 名账号未持有审核员角色，服务端将逐项拒绝并在结果明细中列出。`}
          />
        )}
        <fieldset disabled={busy} className="m-0 grid gap-3 border-0 p-0">
          <form.Field name="cityCodes">
            {(field) => {
              const issue = errorText(field.state.meta.errors);
              return (
                <Form.Item
                  layout="vertical"
                  label={`已启用城市（当前已选 ${selectedCityCount} 个，留空表示清空分城）`}
                  className="mb-0!"
                  validateStatus={issue ? "error" : ""}
                  {...(issue ? { help: issue } : {})}
                >
                  <div className="grid max-h-48 gap-2 overflow-y-auto rounded-md border border-[var(--ant-color-border-secondary)] p-3">
                    {cities.map((city, index) => {
                      const checked = field.state.value.includes(city.value);
                      return (
                        <Checkbox
                          key={city.value}
                          id={`${groupId}-${index}`}
                          checked={checked}
                          aria-checked={checked}
                          onChange={(event) => {
                            field.handleChange(
                              event.target.checked
                                ? [...field.state.value, city.value]
                                : field.state.value.filter((code) => code !== city.value),
                            );
                          }}
                        >
                          {city.label}（<span className="font-mono text-xs">{city.value}</span>）
                        </Checkbox>
                      );
                    })}
                    {cities.length === 0 && (
                      <Typography.Text type="secondary">暂时没有可分配的启用城市。</Typography.Text>
                    )}
                  </div>
                </Form.Item>
              );
            }}
          </form.Field>
          <form.Field name="confirmedOverwrite">
            {(field) => {
              const issue = errorText(field.state.meta.errors);
              return (
                <Form.Item
                  className="mb-0!"
                  validateStatus={issue ? "error" : ""}
                  {...(issue ? { help: issue } : {})}
                >
                  <Checkbox
                    checked={field.state.value}
                    aria-checked={field.state.value}
                    onChange={(event) => field.handleChange(event.target.checked)}
                  >
                    此操作将覆盖所选审核员既有动态分城
                  </Checkbox>
                </Form.Item>
              );
            }}
          </form.Field>
          <form.AppField name="reason">
            {(field) => <field.TextControl label="操作理由" multiline />}
          </form.AppField>
        </fieldset>
        <ProblemNotice error={error} />
        <div className="flex justify-end gap-2 border-t border-[var(--ant-color-border-secondary)] pt-3">
          <Button htmlType="button" autoInsertSpace={false} disabled={busy} onClick={onClose}>
            取消
          </Button>
          <Button
            type="primary"
            danger={selectedCityCount === 0}
            htmlType="submit"
            autoInsertSpace={false}
            {...(busy ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
            disabled={busy}
          >
            {selectedCityCount === 0 ? "确认清空动态分城" : "确认替换动态分城"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
