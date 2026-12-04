import { useQuery } from "@tanstack/react-query";
import { type ReactElement, useEffect, useState } from "react";
import { useCityCode } from "../../../lib/city";
import { publicQuery } from "../../../lib/public-api";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { clearTelegram, readTelegram } from "./pending-telegram";
import { RegisterForm } from "./register-form";

export function RegisterPage({
  redirect,
  inviteCode,
}: {
  redirect?: string | undefined;
  inviteCode?: string | undefined;
}): ReactElement {
  const [pending] = useState(readTelegram);
  useEffect(() => {
    clearTelegram();
  }, []);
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
    <div className="mx-auto grid max-w-md gap-4">
      <h1 className="text-xl font-semibold tracking-tight">注册账号</h1>
      {challenge.isPending ? (
        <ReaderSkeleton />
      ) : challenge.isError || (challenge.data.enabled && !challenge.data.siteKey) ? (
        <QueryError error={challenge.error} retry={() => void challenge.refetch()} />
      ) : (
        <RegisterForm
          pending={pending}
          challenge={challenge.data}
          inviteCode={inviteCode}
          redirect={redirect}
        />
      )}
    </div>
  );
}
