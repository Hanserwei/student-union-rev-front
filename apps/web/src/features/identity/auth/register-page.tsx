import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useCityCode } from "../../../lib/city";
import { publicQuery } from "../../../lib/public-api";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { AccountHeading } from "./account-heading";
import { RegisterForm } from "./register-form";

export function RegisterPage({
  redirect,
  inviteCode,
}: {
  redirect?: string | undefined;
  inviteCode?: string | undefined;
}): ReactElement {
  const city = useCityCode();
  const challenge = useQuery(
    publicQuery(
      city,
      ["registration-challenge"],
      (client, signal) => client.GET("/api/v1/public/auth/registration-challenge", { signal }),
      0,
    ),
  );
  return (
    <div className="mx-auto grid max-w-md grid-cols-1 gap-5 sm:py-5">
      <AccountHeading title="注册账号" hint="创建会员账号，收藏档案，积累积分。" />
      {challenge.isPending ? (
        <ReaderSkeleton />
      ) : challenge.isError || (challenge.data.enabled && !challenge.data.siteKey) ? (
        <QueryError error={challenge.error} retry={() => void challenge.refetch()} />
      ) : (
        <RegisterForm challenge={challenge.data} inviteCode={inviteCode} redirect={redirect} />
      )}
    </div>
  );
}
