import { Button, Input } from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
import { Search } from "lucide-react";
import { type ReactElement, useEffect, useRef } from "react";
import { keywordSchema } from "../schemas/browse";
import { SearchSuggestions } from "./search-suggestions";

export function SearchInput({
  submitted,
  onSearch,
}: {
  submitted: string;
  onSearch: (keyword: string) => void;
}): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  const form = useForm({
    defaultValues: { keyword: submitted },
    onSubmit: ({ value }) => onSearch(keywordSchema.parse(value.keyword)),
  });
  return (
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
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  aria-hidden
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  size={18}
                />
                <Input
                  name={field.name}
                  ref={input}
                  aria-label="搜索档案"
                  placeholder="搜索编号、花名或地标"
                  type="search"
                  autoComplete="off"
                  enterKeyHint="search"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                  className="min-h-11 w-full rounded-lg pl-10 text-base"
                  aria-invalid={!field.state.meta.isValid}
                />
              </div>
              <Button className="min-h-11" type="submit">
                搜索
              </Button>
            </div>
            {field.state.meta.errors[0] && (
              <p role="alert" className="text-sm text-destructive">
                {field.state.meta.errors[0].message}
              </p>
            )}
            <SearchSuggestions draft={field.state.value} submitted={submitted} />
          </>
        )}
      </form.Field>
    </form>
  );
}
