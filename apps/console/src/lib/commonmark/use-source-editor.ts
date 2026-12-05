import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { commonmarkLanguage, markdownKeymap } from "@codemirror/lang-markdown";
import { indentOnInput } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { type RefObject, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { CommonMarkEditorProps } from "./editor-props";
import { insertMarkup, type MarkupCommand } from "./markup-command";

export function useSourceEditor({
  value,
  id,
  label,
  onChange,
  onBlur,
  error,
}: CommonMarkEditorProps): {
  host: RefObject<HTMLDivElement | null>;
  insert: (command: MarkupCommand) => void;
} {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const emitChange = useEffectEvent((next: string) => onChange(next));
  const emitBlur = useEffectEvent(() => onBlur?.());
  const createState = useEffectEvent(() =>
    EditorState.create({
      doc: value,
      extensions: [
        commonmarkLanguage,
        indentOnInput(),
        history(),
        keymap.of([...markdownKeymap, ...defaultKeymap, ...historyKeymap]),
        EditorView.lineWrapping,
        EditorView.theme({ ".cm-content": { minHeight: "256px" } }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) emitChange(update.state.doc.toString());
        }),
        EditorView.domEventHandlers({
          blur: () => {
            emitBlur();
          },
        }),
      ],
    }),
  );
  useLayoutEffect(() => {
    if (!host.current) return;
    const editor = new EditorView({ state: createState(), parent: host.current });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const editor = view.current;
    if (!editor) return;
    // 表单回填或重新加载版本时清空旧文档的撤销栈，普通打字则保留选择区和输入法组合状态。
    if (editor.state.doc.toString() !== value) editor.setState(createState());
    editor.contentDOM.id = id;
    editor.contentDOM.setAttribute("aria-label", label);
    editor.contentDOM.setAttribute("aria-multiline", "true");
    editor.contentDOM.setAttribute("aria-invalid", String(Boolean(error)));
    editor.contentDOM.setAttribute(
      "aria-describedby",
      error ? `${id}-hint ${id}-error` : `${id}-hint`,
    );
  }, [value, id, label, error]);

  function insert(command: MarkupCommand): void {
    if (view.current) insertMarkup(view.current, command);
  }
  return { host, insert };
}
