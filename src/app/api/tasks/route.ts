import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/tasks?workspaceId=X — list tasks for a workspace
export async function GET(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get("workspaceId");

    if (!workspaceId) {
        return NextResponse.json({ error: "workspaceId is required" }, { status: 400 });
    }

    // Verify membership
    const membership = await prisma.workspaceMember.findUnique({
        where: { userId_workspaceId: { userId: session.user.id, workspaceId } },
    });

    if (!membership) {
        return NextResponse.json({ error: "Not a member of this workspace" }, { status: 403 });
    }

    const isAdmin = membership.role === "ADMIN";

    const visibilityFilter = isAdmin
        ? {}
        : {
            OR: [
                { visibility: "PUBLIC" as const },
                { creatorId: session.user.id },
                { assignments: { some: { userId: session.user.id } } },
            ],
        };

    // Build where clause based on role and visibility
    const tasks = await prisma.task.findMany({
        where: {
            workspaceId,
            deletedAt: null,
            parentId: null, // Only top-level tasks
            ...visibilityFilter,
        },
        include: {
            creator: { select: { id: true, username: true, email: true } },
            assignments: {
                include: {
                    user: { select: { id: true, username: true, email: true } },
                },
            },
            subtasks: {
                where: { deletedAt: null, ...visibilityFilter },
                include: {
                    creator: { select: { id: true, username: true, email: true } },
                    assignments: {
                        include: {
                            user: { select: { id: true, username: true, email: true } },
                        },
                    },
                    subtasks: {
                        where: { deletedAt: null, ...visibilityFilter },
                        include: {
                            assignments: {
                                include: {
                                    user: { select: { id: true, username: true, email: true } },
                                },
                            },
                        },
                    },
                },
                orderBy: { dateAssigned: "asc" },
            },
        },
        orderBy: { dateAssigned: "desc" },
    });

    return NextResponse.json(tasks);
}

// POST /api/tasks — create a new task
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
        parentId,
        assigneeIds = [],
    } = body;

    if (!title || !workspaceId) {
        return NextResponse.json(
            { error: "title and workspaceId are required" },
            { status: 400 }
        );
    }

    // Verify membership
    const membership = await prisma.workspaceMember.findUnique({
        where: { userId_workspaceId: { userId: session.user.id, workspaceId } },
    });

    if (!membership) {
        return NextResponse.json({ error: "Not a member of this workspace" }, { status: 403 });
    }

    if (membership.role !== "ADMIN") {
        return NextResponse.json({ error: "Only admins can create tasks" }, { status: 403 });
    }

    // If creating a subtask, verify parent exists
    if (parentId) {
        const parent = await prisma.task.findUnique({ where: { id: parentId } });
        if (!parent || parent.workspaceId !== workspaceId) {
            return NextResponse.json({ error: "Parent task not found" }, { status: 404 });
        }
    }

    const task = await prisma.task.create({
        data: {
            title,
            description: description || null,
            status,
            visibility,
            workspaceId,
            creatorId: session.user.id,
            parentId: parentId || null,
            assignments: {
                create: (assigneeIds as string[]).map((userId: string) => ({ userId })),
            },
        },
        include: {
            creator: { select: { id: true, username: true, email: true } },
            assignments: {
                include: {
                    user: { select: { id: true, username: true, email: true } },
                },
            },
            subtasks: { where: { deletedAt: null } },
        },
    });

    // Create audit log entry
    await prisma.auditLog.create({
        data: {
            action: "CREATED",
            entity: "Task",
            entityId: task.id,
            userId: session.user.id,
            taskId: task.id,
            details: JSON.stringify({ title, status, visibility }),
        },
    });

    // Update assignment frequency for each assignee
    for (const assigneeId of assigneeIds as string[]) {
        await prisma.assignmentFrequency.upsert({
            where: {
                assignerId_assigneeId_workspaceId: {
                    assignerId: session.user.id,
                    assigneeId,
                    workspaceId,
                },
            },
            update: {
                count: { increment: 1 },
                lastAssignedAt: new Date(),
            },
            create: {
                assignerId: session.user.id,
                assigneeId,
                workspaceId,
            },
        });
    }

    return NextResponse.json(task, { status: 201 });
}
