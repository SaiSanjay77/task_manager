import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// PATCH /api/tasks/[id] — update a task
export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    // Find task and check permissions
    const task = await prisma.task.findUnique({
        where: { id },
    });

    if (!task || task.deletedAt) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Check membership and role
    const membership = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: session.user.id,
                workspaceId: task.workspaceId,
            },
        },
    });

    if (!membership) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const isAdmin = membership.role === "ADMIN";
    const isAssigned = task.assignedUserId === session.user.id;

    if (!isAdmin && !isAssigned) {
        return NextResponse.json(
            { error: "Only admins or assigned members can edit this task" },
            { status: 403 }
        );
    }

    const {
        title,
        description,
        status,
        visibility,
        assignedUserId,
        deadline,
        subtasks: subtaskUpdates,
    } = body;

    // Prepare update data
    const updateData: Record<string, unknown> = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (status !== undefined) {
        updateData.status = status;
        if (status === "DONE") {
            updateData.dateFinished = new Date();
        } else {
            updateData.dateFinished = null;
        }
    }
    if (visibility !== undefined) updateData.visibility = visibility;
    if (assignedUserId !== undefined)
        updateData.assignedUserId = assignedUserId || null;
    if (deadline !== undefined)
        updateData.deadline = deadline ? new Date(deadline) : null;

    const updated = await prisma.$transaction(async (tx) => {
        const result = await tx.task.update({
            where: { id },
            data: updateData,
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

        // Handle subtask updates if provided
        if (subtaskUpdates !== undefined && Array.isArray(subtaskUpdates)) {
            // Remove existing subtasks and re-create
            await tx.subtask.deleteMany({ where: { parentTaskId: id } });
            if (subtaskUpdates.length > 0) {
                await tx.subtask.createMany({
                    data: (
                        subtaskUpdates as {
                            title: string;
                            status?: string;
                            assignedUserId?: string;
                        }[]
                    ).map((st) => ({
                        title: st.title,
                        status:
                            (st.status as "TODO" | "IN_PROGRESS" | "DONE") ||
                            "TODO",
                        assignedUserId: st.assignedUserId || null,
                        parentTaskId: id,
                    })),
                });
            }

            // Re-fetch with updated subtasks
            return tx.task.findUniqueOrThrow({
                where: { id },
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
                                select: {
                                    id: true,
                                    username: true,
                                    email: true,
                                },
                            },
                        },
                    },
                },
            });
        }

        // Update assignment frequency
        if (assignedUserId) {
            await tx.assignmentFrequency.upsert({
                where: {
                    assignerId_assigneeId_workspaceId: {
                        assignerId: session.user.id,
                        assigneeId: assignedUserId,
                        workspaceId: task.workspaceId,
                    },
                },
                update: {
                    count: { increment: 1 },
                    lastAssignedAt: new Date(),
                },
                create: {
                    assignerId: session.user.id,
                    assigneeId: assignedUserId,
                    workspaceId: task.workspaceId,
                },
            });
        }

        // Audit log
        await tx.auditLog.create({
            data: {
                action: "MODIFIED",
                entity: "Task",
                entityId: id,
                userId: session.user.id,
                taskId: id,
                details: JSON.stringify(body),
            },
        });

        return result;
    });

    return NextResponse.json(updated);
}

// DELETE /api/tasks/[id] — soft-delete a task
export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const task = await prisma.task.findUnique({
        where: { id },
    });
    if (!task || task.deletedAt) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Check permissions
    const membership = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: session.user.id,
                workspaceId: task.workspaceId,
            },
        },
    });

    if (!membership) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const isAdmin = membership.role === "ADMIN";
    const isAssigned = task.assignedUserId === session.user.id;

    if (!isAdmin && !isAssigned) {
        return NextResponse.json(
            { error: "Only admins or assigned members can delete" },
            { status: 403 }
        );
    }

    // Soft delete task (subtask cascade deletion handled by DB on hard delete;
    // for soft delete we also delete subtasks)
    await prisma.$transaction(async (tx) => {
        await tx.task.update({
            where: { id },
            data: { deletedAt: new Date() },
        });

        // Remove subtasks (hard delete since tasks are soft-deleted)
        await tx.subtask.deleteMany({ where: { parentTaskId: id } });

        // Audit log
        await tx.auditLog.create({
            data: {
                action: "DELETED",
                entity: "Task",
                entityId: id,
                userId: session.user.id,
                taskId: id,
                details: JSON.stringify({ title: task.title }),
            },
        });
    });

    return NextResponse.json({ message: "Task deleted" });
}
