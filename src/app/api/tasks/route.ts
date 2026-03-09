import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
    getTaskVisibilityFilter,
    filterSubtasksForUser,
} from "@/lib/permissions";

// GET /api/tasks?workspaceId=X — list tasks for a workspace
export async function GET(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get("workspaceId");
    const statusFilter = searchParams.get("status"); // comma-separated: "TODO,IN_PROGRESS" or "DONE"
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    if (!workspaceId) {
        return NextResponse.json(
            { error: "workspaceId is required" },
            { status: 400 }
        );
    }

    // Verify membership
    const membership = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: { userId: session.user.id, workspaceId },
        },
    });

    if (!membership) {
        return NextResponse.json(
            { error: "Not a member of this workspace" },
            { status: 403 }
        );
    }

    const isAdmin = membership.role === "ADMIN";
    const visibilityFilter = getTaskVisibilityFilter(session.user.id, isAdmin);

    // Build status filter
    const statusWhere: Record<string, unknown> = {};
    if (statusFilter) {
        const statuses = statusFilter.split(",").map((s) => s.trim());
        statusWhere.status = { in: statuses };
    }

    // Build date filter (for history)
    const dateWhere: Record<string, unknown> = {};
    if (dateFrom || dateTo) {
        dateWhere.dateFinished = {};
        if (dateFrom)
            (dateWhere.dateFinished as Record<string, unknown>).gte =
                new Date(dateFrom);
        if (dateTo)
            (dateWhere.dateFinished as Record<string, unknown>).lte =
                new Date(dateTo);
    }

    // Fetch tasks with subtasks
    const tasks = await prisma.task.findMany({
        where: {
            workspaceId,
            deletedAt: null,
            ...visibilityFilter,
            ...statusWhere,
            ...dateWhere,
        },
        include: {
            creator: { select: { id: true, username: true, email: true } },
            assignedUser: {
                select: { id: true, username: true, email: true },
            },
            subtasks: {
                include: {
                    assignedUser: {
                        select: { id: true, username: true, email: true },
                    },
                },
            },
        },
        orderBy: { dateAssigned: "desc" },
    });

    // Apply ghost visibility filter to subtasks
    const filtered = tasks.map((task) => ({
        ...task,
        subtasks: filterSubtasksForUser(
            task.subtasks,
            session.user.id,
            isAdmin
        ),
    }));

    return NextResponse.json(filtered);
}

// POST /api/tasks — create a new task (with optional inline subtasks)
export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
        title,
        description,
        status = "TODO",
        visibility = "PUBLIC",
        workspaceId,
        assignedUserId,
        deadline,
        subtasks = [],
    } = body;

    if (!title || !workspaceId) {
        return NextResponse.json(
            { error: "title and workspaceId are required" },
            { status: 400 }
        );
    }

    // Verify membership
    const membership = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: { userId: session.user.id, workspaceId },
        },
    });

    if (!membership) {
        return NextResponse.json(
            { error: "Not a member of this workspace" },
            { status: 403 }
        );
    }

    if (membership.role !== "ADMIN") {
        return NextResponse.json(
            { error: "Only admins can create tasks" },
            { status: 403 }
        );
    }

    // Create task + subtasks in a transaction
    const task = await prisma.$transaction(async (tx) => {
        const created = await tx.task.create({
            data: {
                title,
                description: description || null,
                status,
                visibility,
                workspaceId,
                creatorId: session.user.id,
                assignedUserId: assignedUserId || null,
                deadline: deadline ? new Date(deadline) : null,
                subtasks: {
                    create: (
                        subtasks as {
                            title: string;
                            assignedUserId?: string;
                        }[]
                    ).map((st) => ({
                        title: st.title,
                        assignedUserId: st.assignedUserId || null,
                    })),
                },
            },
            include: {
                creator: {
                    select: { id: true, username: true, email: true },
                },
                assignedUser: {
                    select: { id: true, username: true, email: true },
                },
                subtasks: {
                    include: {
                        assignedUser: {
                            select: { id: true, username: true, email: true },
                        },
                    },
                },
            },
        });

        // Create audit log entry
        await tx.auditLog.create({
            data: {
                action: "CREATED",
                entity: "Task",
                entityId: created.id,
                userId: session.user.id,
                taskId: created.id,
                details: JSON.stringify({
                    title,
                    status,
                    visibility,
                    subtaskCount: subtasks.length,
                }),
            },
        });

        // Update assignment frequency
        if (assignedUserId) {
            await tx.assignmentFrequency.upsert({
                where: {
                    assignerId_assigneeId_workspaceId: {
                        assignerId: session.user.id,
                        assigneeId: assignedUserId,
                        workspaceId,
                    },
                },
                update: {
                    count: { increment: 1 },
                    lastAssignedAt: new Date(),
                },
                create: {
                    assignerId: session.user.id,
                    assigneeId: assignedUserId,
                    workspaceId,
                },
            });
        }

        return created;
    });

    return NextResponse.json(task, { status: 201 });
}
