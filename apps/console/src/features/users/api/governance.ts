import { ApiProblemError, type components } from "@student-union/api-client";
import { adminClient } from "../../../lib/clients";

type Models = components["schemas"];
export async function setAccountStatus(
  userId: string,
  activate: boolean,
  body: Models["VersionedGovernanceReason"],
): Promise<void> {
  const path = activate
    ? "/api/v1/admin/users/{userId}/activate"
    : "/api/v1/admin/users/{userId}/suspend";
  await adminClient.fetch.POST(path, { params: { path: { userId } }, body });
}
export async function revokeSessions(userId: string, reason: string): Promise<number> {
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/users/{userId}/sessions/revoke-all",
    { params: { path: { userId } }, body: { reason } },
  );
  if (!data) throw new Error("未收到会话吊销结果，请刷新账号详情核对。");
  return data.revokedSessionCount;
}
export async function resetPassword(
  userId: string,
  body: Models["ResetPasswordRequest"],
): Promise<number> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/users/{userId}/password/reset", {
    params: { path: { userId } },
    body,
  });
  if (!data) throw new Error("未收到密码重置结果，请刷新账号详情核对。");
  return data.revokedSessionCount;
}
export async function replaceRoles(userId: string, body: Models["RoleReplacement"]): Promise<void> {
  await adminClient.fetch.PUT("/api/v1/admin/users/{userId}/roles", {
    params: { path: { userId } },
    body,
  });
}
export async function replaceCities(
  userId: string,
  body: Models["ReviewCityReplacement"],
): Promise<void> {
  await adminClient.fetch.PUT("/api/v1/admin/users/{userId}/review-cities", {
    params: { path: { userId } },
    body,
  });
}
export async function unlinkTelegram(
  userId: string,
  body: Models["VersionedGovernanceReason"],
): Promise<void> {
  try {
    await adminClient.fetch.DELETE("/api/v1/admin/users/{userId}/telegram", {
      params: { path: { userId } },
      body,
    });
  } catch (error) {
    if (error instanceof ApiProblemError && error.status === 404) {
      error.message = "该会员或 Telegram 绑定已不存在。请刷新账号详情查看当前状态。";
    }
    throw error;
  }
}
