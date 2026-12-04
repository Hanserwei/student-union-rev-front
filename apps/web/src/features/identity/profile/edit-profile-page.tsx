import { isUnauthorizedError } from "@student-union/api-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { changeSession, memberKey, meQueryOptions, refreshProfile } from "../api/session";
import { AvatarForm } from "./avatar-form";
import { DisplayNameForm } from "./display-name-form";

export function EditProfilePage(): ReactElement {
  const cache = useQueryClient();
  const me = useQuery(meQueryOptions());
  if (me.isPending) return <ReaderSkeleton />;
  if (me.isError) return <QueryError error={me.error} retry={() => void me.refetch()} />;
  if (!me.data)
    return (
      <Link
        to="/login"
        search={{ redirect: "/me/profile" }}
        className="inline-flex min-h-11 items-center text-primary"
      >
        登录后编辑资料
      </Link>
    );
  const account = me.data;
  async function handleError(error: unknown): Promise<void> {
    if (
      isUnauthorizedError(error) &&
      memberKey(cache.getQueryData(meQueryOptions().queryKey)) === memberKey(account)
    ) {
      await changeSession(cache, "guest");
    }
  }
  return (
    <div key={memberKey(account)} className="mx-auto grid max-w-md gap-4">
      <h1 className="text-xl font-semibold tracking-tight">编辑资料</h1>
      <DisplayNameForm
        initialValue={account.displayName ?? ""}
        onSaved={() => refreshProfile(cache)}
        onError={handleError}
      />
      <AvatarForm account={account} onSaved={() => refreshProfile(cache)} onError={handleError} />
    </div>
  );
}
