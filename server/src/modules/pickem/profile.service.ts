import { eq } from "drizzle-orm";
import { profiles } from "../../../drizzle/schema";
import { db } from "../../lib/db";
import { withDbSpan, withSpan } from "../../lib/span";

const UNIQUE_VIOLATION = "23505"; // Postgres error code

// Drizzle wraps the database's own error in `cause`
function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const cause = error.cause as { code?: string } | undefined;
  return cause?.code === UNIQUE_VIOLATION;
}

export const getUsernameService = async (
  userId: string,
): Promise<string | null> => {
  return await withSpan("profile.getUsername", {}, async (span) => {
    const rows = await withDbSpan("profiles", () =>
      db
        .select({ username: profiles.username })
        .from(profiles)
        .where(eq(profiles.userId, userId))
        .limit(1),
    );
    span.setAttribute("profile.found", rows.length > 0);
    return rows[0]?.username ?? null;
  });
};

// Sets or changes a username. Returns false if someone else has it.
// The unique index decides, so two people can't claim a name at the same moment.
export const saveUsernameService = async (
  userId: string,
  username: string,
): Promise<boolean> => {
  return await withSpan("profile.saveUsername", {}, async (span) => {
    try {
      await withDbSpan(
        "profiles",
        () =>
          db
            .insert(profiles)
            .values({ userId, username })
            .onConflictDoUpdate({
              target: profiles.userId,
              set: { username, updatedAt: new Date() },
            }),
        "INSERT",
      );
      span.setAttribute("profile.username_taken", false);
      return true;
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      span.setAttribute("profile.username_taken", true);
      return false;
    }
  });
};
