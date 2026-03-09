import type { Subtask } from "@/generated/prisma/client";

/**
 * Returns a Prisma `where` clause for filtering tasks based on user role.
 * - Admin: sees everything
 * - Member: sees PUBLIC tasks + tasks assigned to them + tasks they created
 */
export function getTaskVisibilityFilter(userId: string, isAdmin: boolean) {
    if (isAdmin) return {};
    return {
        OR: [
            { visibility: "PUBLIC" as const },
            { creatorId: userId },
            { assignedUserId: userId },
        ],
    };
}

/**
 * Ghost visibility filter for subtasks.
 * - Admin: sees all subtasks
 * - Any other user: sees ONLY subtasks assigned to them
 *   (even the main task assignee cannot see other users' subtasks)
 */
export function filterSubtasksForUser<
    T extends Pick<Subtask, "assignedUserId">,
>(subtasks: T[], userId: string, isAdmin: boolean): T[] {
    if (isAdmin) return subtasks;
    return subtasks.filter(
        (st) => st.assignedUserId === userId
    );
}

/**
 * Returns a human-readable remaining time string from a deadline.
 * Examples: "12 hours left", "3 days left", "Overdue by 2 days"
 */
export function getRemainingTime(deadline: Date | string): string {
    const now = new Date();
    const dl = new Date(deadline);
    const diffMs = dl.getTime() - now.getTime();
    const absDiffMs = Math.abs(diffMs);

    const minutes = Math.floor(absDiffMs / (1000 * 60));
    const hours = Math.floor(absDiffMs / (1000 * 60 * 60));
    const days = Math.floor(absDiffMs / (1000 * 60 * 60 * 24));

    if (diffMs < 0) {
        // Overdue
        if (days > 0) return `Overdue by ${days}d`;
        if (hours > 0) return `Overdue by ${hours}h`;
        return `Overdue by ${minutes}m`;
    }

    // Upcoming
    if (days > 0) return `${days}d left`;
    if (hours > 0) return `${hours}h left`;
    if (minutes > 0) return `${minutes}m left`;
    return "Due now";
}
