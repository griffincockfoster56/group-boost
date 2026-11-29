import { decrypt } from "../crypto";
import type { Db } from "../db/client";
import { apiCalls, type groups } from "../db/schema";
import { createMockXApi } from "./mock";
import { createRealXApi } from "./real";
import type { ApiCallLog, XApi } from "./types";

export * from "./types";
export { buildFromQueries, XApiError } from "./real";
export { mockUserId } from "./mock";

type Group = typeof groups.$inferSelect;

/** A group uses the mock X when X_API_MODE=mock, or when its client id is literally "mock" (demo groups). */
export function isMockGroup(group: Pick<Group, "xClientId">): boolean {
  return process.env.X_API_MODE === "mock" || group.xClientId === "mock";
}

/** X client bound to one group's own credentials. Every call is recorded in api_calls. */
export function xForGroup(db: Db, group: Group): XApi {
  const keepRaw = group.settings.rawRetentionDays > 0;
  const log = (call: ApiCallLog) => {
    void db
      .insert(apiCalls)
      .values({
        groupId: group.id,
        endpoint: call.endpoint,
        status: call.status,
        resultCount: call.resultCount,
        durationMs: call.durationMs,
        response: keepRaw ? (call.response ?? null) : null,
        error: call.error,
      })
      .catch((err) => console.error("api_calls insert failed", err));
  };
  if (isMockGroup(group)) return createMockXApi(log);
  return createRealXApi(
    {
      clientId: group.xClientId,
      clientSecret: group.xClientSecretEnc ? decrypt(group.xClientSecretEnc) : undefined,
      bearerToken: decrypt(group.xBearerEnc),
    },
    log,
  );
}
