import type { EditorView } from "@codemirror/view";

export type MarkupCommand = "heading" | "bold" | "list" | "link";

export function insertMarkup(view: EditorView, command: MarkupCommand): void {
  const { doc, selection } = view.state;
  const { from, to } = selection.main;
  if (command === "list" || command === "heading") {
    const first = doc.lineAt(from);
    const last = doc.lineAt(to > from ? to - 1 : to);
    const changes = [];
    for (let n = first.number; n <= last.number; n++) {
      changes.push({ from: doc.line(n).from, insert: command === "list" ? "- " : "## " });
    }
    view.dispatch({ changes, userEvent: "input", scrollIntoView: true });
  } else {
    const label = doc.sliceString(from, to) || (command === "bold" ? "加粗文字" : "链接文字");
    const link = "https://example.org";
    const insert = command === "bold" ? `**${label}**` : `[${label}](${link})`;
    const anchor = from + (command === "bold" ? 2 : label.length + 3);
    view.dispatch({
      changes: { from, to, insert },
      selection: { anchor, head: anchor + (command === "bold" ? label.length : link.length) },
      userEvent: "input",
      scrollIntoView: true,
    });
  }
  view.focus();
}
