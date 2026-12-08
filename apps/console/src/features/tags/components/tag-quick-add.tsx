import { PlusOutlined } from "@ant-design/icons";
import { useStore } from "@tanstack/react-form";
import { App, Button, Form, Input, type InputRef } from "antd";
import { type KeyboardEvent, type ReactElement, useEffect, useId, useRef, useState } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText, remoteFieldErrors } from "../../../lib/forms/field-errors";
import { ProblemNotice } from "../../../lib/problem-notice";
import { saveTag } from "../api/tags";
import { tagSchema } from "../schemas/tags";
import { createShortCodeSuffix, generateTagCode } from "./tag-helpers";

interface TagQuickAddProps {
  groupId: string;
  onCreated: () => Promise<void>;
}

const quickTagSchema = tagSchema.pick({ name: true, code: true });

/** 快捷录入沿用标签表单的字段契约，每次成功后为下一条标签重新生成编码。 */
export function TagQuickAdd({ groupId, onCreated }: TagQuickAddProps): ReactElement {
  const { message } = App.useApp();
  const [active, setActive] = useState(false);
  const [requestError, setRequestError] = useState<unknown>();
  const nameRef = useRef<InputRef>(null);
  const codeRef = useRef<InputRef>(null);
  const suffix = useRef("");
  const customCode = useRef(false);
  const id = useId();
  const form = useEditorForm({
    defaultValues: { name: "", code: "" },
    validators: { onSubmit: quickTagSchema },
    onSubmit: async ({ value, formApi }) => {
      setRequestError(undefined);
      try {
        await saveTag({
          groupId,
          code: value.code.trim(),
          name: value.name.trim(),
          description: "",
          supportNote: null,
          quickFilter: false,
          enabled: true,
        });
        await onCreated();
        message.success(`已添加标签「${value.name.trim()}」`);
        formApi.reset();
        suffix.current = createShortCodeSuffix();
        customCode.current = false;
        nameRef.current?.focus();
      } catch (failure) {
        const fields = remoteFieldErrors(failure);
        formApi.setErrorMap({ onSubmit: { fields } });
        const names = Object.keys(fields);
        if (!names.length || names.some((field) => field !== "name" && field !== "code")) {
          setRequestError(failure);
        }
        (fields.code && !fields.name ? codeRef : nameRef).current?.focus();
      }
    },
  });
  const busy = useStore(form.store, (state) => state.isSubmitting);

  useEffect(() => {
    if (active) nameRef.current?.focus();
  }, [active]);

  function close(): void {
    if (form.state.isSubmitting) return;
    setActive(false);
    form.reset();
    customCode.current = false;
    setRequestError(undefined);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!form.state.isSubmitting) void form.handleSubmit();
    }
  }

  if (!active) {
    return (
      <div className="border-t border-[var(--ant-color-border-secondary)] p-2.5">
        <Button
          type="dashed"
          block
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={() => {
            suffix.current = createShortCodeSuffix();
            setActive(true);
          }}
          className="touch-target justify-start! text-[var(--ant-color-text-secondary)]!"
        >
          添加标签
        </Button>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="grid gap-2 border-t border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-quaternary)] p-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!form.state.isSubmitting) void form.handleSubmit();
      }}
    >
      <div className="flex flex-wrap items-start gap-2">
        {(["name", "code"] as const).map((name) => (
          <form.Field key={name} name={name}>
            {(field) => {
              const isName = name === "name";
              const issue = errorText(field.state.meta.errors);
              const errorId = `${id}-${name}-error`;
              return (
                <Form.Item
                  className={isName ? "mb-0! min-w-48 flex-1" : "mb-0! w-44"}
                  validateStatus={issue ? "error" : ""}
                  {...(issue ? { help: <span id={errorId}>{issue}</span> } : {})}
                >
                  <Input
                    className="touch-target"
                    ref={isName ? nameRef : codeRef}
                    value={field.state.value}
                    readOnly={busy}
                    aria-invalid={Boolean(issue)}
                    aria-describedby={issue ? errorId : undefined}
                    aria-label={isName ? "快速添加标签名称" : "快速添加标签编码"}
                    placeholder={isName ? "输入标签名称，回车快速添加（Esc 退出）" : "自动生成"}
                    {...(isName
                      ? {}
                      : {
                          prefix: (
                            <span className="font-sans text-[var(--ant-color-text-tertiary)]">
                              编码
                            </span>
                          ),
                          classNames: {
                            prefix: "mr-2!",
                            ...(field.state.value ? { input: "font-mono" } : {}),
                          },
                        })}
                    onBlur={field.handleBlur}
                    onChange={(event) => {
                      const value = event.target.value;
                      setRequestError(undefined);
                      if (isName) {
                        field.handleChange(value);
                        if (!customCode.current)
                          form.setFieldValue("code", generateTagCode(value, suffix.current));
                      } else {
                        customCode.current = Boolean(value);
                        field.handleChange(
                          value || generateTagCode(form.state.values.name, suffix.current),
                        );
                      }
                    }}
                    onKeyDown={handleKeyDown}
                  />
                </Form.Item>
              );
            }}
          </form.Field>
        ))}
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="primary"
            className="touch-target"
            htmlType="submit"
            autoInsertSpace={false}
            loading={busy}
          >
            添加
          </Button>
          <Button className="touch-target" autoInsertSpace={false} disabled={busy} onClick={close}>
            取消
          </Button>
        </div>
      </div>
      <ProblemNotice error={requestError} />
    </form>
  );
}
