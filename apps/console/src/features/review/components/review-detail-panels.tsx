import { Grid, Splitter } from "antd";
import type { ReactElement, ReactNode } from "react";

interface ReviewDetailPanelsProps {
  materials: ReactNode;
  decision: ReactNode;
}

export function ReviewDetailPanels({ materials, decision }: ReviewDetailPanelsProps): ReactElement {
  const wide = Boolean(Grid.useBreakpoint().lg);
  // 同一份材料和决定表单只改变排列方向。切换对象、版本或显式重载时由页面的 key 重置核验。
  return (
    <Splitter
      orientation={wide ? "horizontal" : "vertical"}
      className={wide ? "items-start" : "h-auto!"}
      classNames={wide ? {} : { panel: "w-full flex-none!", dragger: { default: "hidden!" } }}
    >
      <Splitter.Panel defaultSize="62%" min="40%" max="75%" resizable={wide}>
        <div className={wide ? "min-w-0 pr-3" : "min-w-0"}>{materials}</div>
      </Splitter.Panel>
      <Splitter.Panel min={wide ? 300 : 0} resizable={wide}>
        <div className={wide ? "min-w-0 pl-3" : "min-w-0 pt-4"}>{decision}</div>
      </Splitter.Panel>
    </Splitter>
  );
}
