import { Button, Tooltip } from "@student-union/ui";
import { Copy } from "lucide-react";
import { type ReactElement, useState } from "react";

export function TraceId({ value }: { value: string }): ReactElement {
  const [feedback, setFeedback] = useState<{ value: string; message: string }>();
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback({ value, message: "已复制" });
    } catch {
      setFeedback({ value, message: "请选中编号手动复制" });
    }
  }
  return (
    <div className="grid w-fit max-w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2">
      <code className="min-w-0 truncate text-xs">{value}</code>
      <Tooltip
        trigger={
          <Button size="icon" variant="ghost" aria-label="复制追踪编号" onClick={copy}>
            <Copy aria-hidden="true" size={15} />
          </Button>
        }
      >
        复制追踪编号 · {value}
      </Tooltip>
      {feedback?.value === value && (
        <span role="status" className="col-span-2 text-xs text-muted-foreground">
          {feedback.message}
        </span>
      )}
    </div>
  );
}
