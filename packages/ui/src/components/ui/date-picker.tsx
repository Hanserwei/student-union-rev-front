import type { ReactElement } from "react";
import type { DatePickerProps } from "../../lib/date-picker-props";
import { PickerField } from "./picker-field";

/** 自然日可从月历、今天或昨天选择，也可直接粘贴 YYYY-MM-DD。 */
export function DatePicker(props: DatePickerProps): ReactElement {
  return <PickerField {...props} kind="day" />;
}
