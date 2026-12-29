import type { ContentStatus, Role } from "@prisma/client";
import { prisma } from "../config/prisma";
import { forbidden } from "../utils/errors";

export type SafeRole = Role;

export function canPublish(role: Role): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export async function getCoordinatorSdgIds(userId: string): Promise<string[]> {
  const rows = await prisma.userSdg.findMany({
    where: { userId },
    select: { sdgId: true },
  });
  return rows.map((r) => r.sdgId);
}

/**
 * Determines the status an item should end up in given the caller's role and
 * the requested status. Editors and coordinators may only save drafts or
 * submit for review — they can never publish.
 */
export function resolveStatusForRole(
  role: Role,
  requested: string | undefined,
  fallback: ContentStatus
): ContentStatus {
  if (canPublish(role)) {
    if (!requested) return fallback;
    if (["DRAFT", "PENDING_REVIEW", "PUBLISHED", "ARCHIVED"].includes(requested)) {
      return requested as ContentStatus;
    }
    return fallback;
  }

  // EDITOR / SDG_COORDINATOR
  return requested === "PENDING_REVIEW" ? "PENDING_REVIEW" : "DRAFT";
}

/**
 * Coordinators may only attach content to their assigned SDGs, and must
 * attach at least one assigned SDG.
 */
export async function assertCoordinatorSdgScope(
  user: { id: string; role: Role },
  sdgIds: string[]
): Promise<void> {
  if (user.role !== "SDG_COORDINATOR") return;

  const assigned = await getCoordinatorSdgIds(user.id);
  if (assigned.length === 0) {
    throw forbidden("No SDG categories have been assigned to your account yet.");
  }
  if (!sdgIds.length || !sdgIds.every((id) => assigned.includes(id))) {
    throw forbidden("You can only manage content linked to your assigned SDG categories.");
  }
}

/**
 * For updates, coordinators may only edit items currently linked exclusively
 * to their assigned SDGs.
 */
export async function assertCoordinatorCanAccessItem(
  user: { id: string; role: Role },
  currentSdgIds: string[]
): Promise<void> {
  if (user.role !== "SDG_COORDINATOR") return;

  const assigned = await getCoordinatorSdgIds(user.id);
  if (
    currentSdgIds.length === 0 ||
    !currentSdgIds.every((id) => assigned.includes(id))
  ) {
    throw forbidden("This content belongs to SDG categories outside your assignment.");
  }
}

/** Prisma `where` fragment scoping coordinator list views to their SDGs. */
export async function coordinatorListSdgFilter(
  user: { id: string; role: Role }
): Promise<{ sdgId: { in: string[] } } | null> {
  if (user.role !== "SDG_COORDINATOR") return null;
  const assigned = await getCoordinatorSdgIds(user.id);
  return { sdgId: { in: assigned } };
}
