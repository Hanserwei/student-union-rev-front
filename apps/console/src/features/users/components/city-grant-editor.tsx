import { Button, Dialog, DialogContent, DialogTitle, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ComponentProps, ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { cityOptions } from "../../regions";
import { GrantEditor } from "./grant-editor";

export function CityGrantEditor(
  props: Omit<ComponentProps<typeof GrantEditor>, "kind" | "cities">,
): ReactElement {
  const sites = useQuery(cityOptions());
  if (sites.isError || sites.isPending)
    return (
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) props.onClose();
        }}
      >
        <DialogContent>
          <DialogTitle>替换动态分城</DialogTitle>
          {sites.isPending ? (
            <Skeleton className="h-24" />
          ) : (
            <ProblemNotice error={sites.error} onRetry={() => void sites.refetch()} />
          )}
          <Button variant="outline" onClick={props.onClose}>
            取消
          </Button>
        </DialogContent>
      </Dialog>
    );
  const cities = sites.data.flatMap((c) =>
    c.enabled && c.code ? [{ value: c.code, label: c.name ?? c.code }] : [],
  );
  return <GrantEditor {...props} kind="cityCodes" cities={cities} />;
}
