import { createAdminClient, createWebClient } from "@student-union/api-client";

export const publicClient = createWebClient();
export const adminClient = createAdminClient();
