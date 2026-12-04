/** value 为 CommonMark 原文。服务端字段错误与客户端校验共用 error。 */
export interface CommonMarkEditorProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: (() => void) | undefined;
  error?: string | undefined;
}
