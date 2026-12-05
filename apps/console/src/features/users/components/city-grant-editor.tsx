import { useQuery } from "@tanstack/react-query";
import { Button, Modal, Skeleton } from "antd";
import type { ComponentProps, ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { cityOptions } from "../../regions";
import { GrantEditor } from "./grant-editor";

export function CityGrantEditor(
  props: Omit<ComponentProps<typeof GrantEditor>, "kind" | "cities">,
): ReactElement {
  const sites = useQuery(cityOptions());
  if (sites.isError || sites.isPending) {
    return (
      <Modal
        open
        title="替换动态分城"
        destroyOnHidden
        mask={{ closable: false }}
        footer={null}
        onCancel={props.onClose}
      >
        <div className="grid gap-3 pt-2">
          {sites.isPending ? (
            <Skeleton active paragraph={{ rows: 3 }} />
          ) : (
            <ProblemNotice error={sites.error} onRetry={() => void sites.refetch()} />
          )}
          <div className="flex justify-end">
            <Button autoInsertSpace={false} onClick={props.onClose}>
              取消
            </Button>
          </div>
        </div>
      </Modal>
    );
  }
  const cities = sites.data.flatMap((c) =>
    c.enabled && c.code ? [{ value: c.code, label: c.name ?? c.code }] : [],
  );
  return <GrantEditor {...props} kind="cityCodes" cities={cities} />;
}
