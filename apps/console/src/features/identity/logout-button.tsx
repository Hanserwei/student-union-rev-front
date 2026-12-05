import { LogoutOutlined } from "@ant-design/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Button } from "antd";
import type { ReactElement } from "react";
import { publicClient } from "../../lib/clients";
import { ProblemNotice } from "../../lib/problem-notice";
import { sessionChanged } from "../../lib/session";

export function LogoutButton(): ReactElement {
  const client = useQueryClient();
  const router = useRouter();
  const logout = useMutation({
    mutationKey: ["console", "logout"],
    mutationFn: async () => {
      await publicClient.fetch.POST("/api/v1/auth/logout");
      await sessionChanged(client);
      router.clearCache();
      await router.navigate({ to: "/login", replace: true });
    },
  });
  return (
    <div>
      <Button
        type="text"
        loading={logout.isPending}
        icon={<LogoutOutlined aria-hidden="true" />}
        onClick={() => logout.mutate()}
      >
        退出登录
      </Button>
      {logout.isError && <ProblemNotice error={logout.error} />}
    </div>
  );
}
