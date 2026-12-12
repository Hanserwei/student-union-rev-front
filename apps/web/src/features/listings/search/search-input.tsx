import { Button, Input } from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
import { Search, X } from "lucide-react";
import { type ReactElement, type ReactNode, useEffect, useRef } from "react";
import { keywordSchema } from "../schemas/browse";
import { SearchSuggestions } from "./search-suggestions";

export function SearchInput({
  submitted,
  onSearch,
  onClear,
  history,
  children,
}: {
  submitted: string;
  onSearch: (keyword: string) => void;
  onClear: () => void;
  history: ReactNode;
  children: ReactNode;
}): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!submitted) input.current?.focus();
  }, [submitted]);
  const form = useForm({
    defaultValues: { keyword: submitted },
    onSubmit: ({ value }) => {
      input.current?.blur();
      onSearch(keywordSchema.parse(value.keyword));
    },
  });
  return (
    <>
      <form
        aria-label="档案搜索"
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="keyword" validators={{ onSubmit: keywordSchema }}>
          {(field) => (
            <>
              <div className="flex min-w-0 items-center gap-2 rounded-full bg-surface-subtle p-1.5 ps-4 has-[input:focus]:bg-card has-[input:focus]:shadow-card has-[input:focus]:ring-2 has-[input:focus]:ring-ring has-[input[aria-invalid=true]]:ring-destructive motion-safe:transition-[background-color,box-shadow]">
                <Search aria-hidden className="shrink-0 text-muted-foreground" size={19} />
                <Input
                  name={field.name}
                  ref={input}
                  aria-label="搜索档案"
                  placeholder="搜索编号、花名或地标"
                  type="search"
                  autoComplete="off"
                  enterKeyHint="search"
                  value={field.state.value}
                  onChange={(event) => {
                    const next = event.target.value;
                    field.handleChange(next);
                    if (submitted && !next) onClear();
                  }}
                  onBlur={field.handleBlur}
                  className="min-h-11 flex-1 rounded-none border-0 bg-transparent px-0 text-base tabular-nums focus-visible:bg-transparent focus-visible:outline-none md:text-base [&::-webkit-search-cancel-button]:hidden"
                  aria-invalid={!field.state.meta.isValid}
                />
                {field.state.value && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="清空搜索词"
                    onClick={() => {
                      field.handleChange("");
                      input.current?.focus();
                      if (submitted) onClear();
                    }}
                  >
                    <X
                      aria-hidden
                      size={19}
                      className="rounded-full bg-secondary p-0.5 text-muted-foreground"
                    />
                  </Button>
                )}
                <Button className="min-h-11 rounded-full px-5" type="submit">
                  搜索
                </Button>
              </div>
              {field.state.meta.errors[0] && (
                <p role="alert" className="text-sm text-destructive">
                  {field.state.meta.errors[0].message}
                </p>
              )}
            </>
          )}
        </form.Field>
      </form>
      <form.Subscribe selector={(state) => state.values.keyword.trim()}>
        {(draft) =>
          !draft ? history : draft === submitted ? children : <SearchSuggestions draft={draft} />
        }
      </form.Subscribe>
    </>
  );
}
