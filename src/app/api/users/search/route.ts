import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/users/search?q=abc&workspaceId=X
// Smart suggestion algorithm:
// 1. Query AssignmentFrequency for current user's frequent assignees
// 2. Fuzzy-match User.email and User.username with LIKE (case-insensitive for PostgreSQL)
// 3. Merge results with frequency-first priority
export async function GET(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || "";
    const workspaceId = searchParams.get("workspaceId");

    if (!workspaceId) {
        return NextResponse.json(
            { error: "workspaceId is required" },
            { status: 400 }
        );
    }

    const limit = 5;

    // Step 1: Get frequent assignees for this user in this workspace
    const frequentAssignees = await prisma.assignmentFrequency.findMany({
        where: {
            assignerId: session.user.id,
            workspaceId,
            ...(query
                ? {
                      assignee: {
                          OR: [
                              {
                                  username: {
                                      contains: query,
                                      mode: "insensitive" as const,
                                  },
                              },
                              {
                                  email: {
                                      contains: query,
                                      mode: "insensitive" as const,
                                  },
                              },
                          ],
                      },
                  }
                : {}),
        },
        include: {
            assignee: {
                select: { id: true, username: true, email: true },
            },
        },
        orderBy: [{ count: "desc" }, { lastAssignedAt: "desc" }],
        take: limit,
    });

    const frequentIds = new Set(frequentAssignees.map((f) => f.assignee.id));
    const results = frequentAssignees.map((f) => ({
        ...f.assignee,
        frequency: f.count,
        isFrequent: true,
    }));

    // Step 2: Fill remaining slots with workspace members
    if (results.length < limit) {
        const remaining = limit - results.length;
        const searchUsers = await prisma.user.findMany({
            where: {
                id: {
                    notIn: [...Array.from(frequentIds), session.user.id],
                },
                memberships: {
                    some: { workspaceId },
                },
                ...(query.length > 0
                    ? {
                          OR: [
                              {
                                  username: {
                                      contains: query,
                                      mode: "insensitive" as const,
                                  },
                              },
                              {
                                  email: {
                                      contains: query,
                                      mode: "insensitive" as const,
                                  },
                              },
                          ],
                      }
                    : {}),
            },
            select: { id: true, username: true, email: true },
            take: remaining,
        });

        for (const u of searchUsers) {
            results.push({
                ...u,
                frequency: 0,
                isFrequent: false,
            });
        }
    }

    return NextResponse.json(results);
}
