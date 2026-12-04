import type { ReactElement } from "react";
import type { DateTimePickerProps } from "../../lib/date-picker-props";
import { PickerField } from "./picker-field";

/** 编辑本地或 UTC 墙钟时间，日期与时分单独调整时保留已有秒和毫秒。 */
export function DateTimePicker(props: DateTimePickerProps): ReactElement {
  return <PickerField {...props} kind="dateTime" />;
}
