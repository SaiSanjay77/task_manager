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
        include: {
            assignments: true,
        },
    });

    if (!task || task.deletedAt) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Check membership and role
    const membership = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: { userId: session.user.id, workspaceId: task.workspaceId },
        },
    });

    if (!membership) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const isAdmin = membership.role === "ADMIN";
    const isAssigned = task.assignments.some((a) => a.userId === session.user.id);

    if (!isAdmin && !isAssigned) {
        return NextResponse.json({ error: "Only admins or assigned members can edit this task" }, { status: 403 });
    }

    const { title, description, status, visibility, assigneeIds } = body;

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

    const updated = await prisma.task.update({
        where: { id },
        data: updateData,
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

    // Handle assignment updates
    if (assigneeIds !== undefined) {
        // Remove old and create new assignments
        await prisma.taskAssignment.deleteMany({ where: { taskId: id } });
        await prisma.taskAssignment.createMany({
            data: (assigneeIds as string[]).map((userId: string) => ({
                taskId: id,
                userId,
            })),
        });

        // Update frequency
        for (const assigneeId of assigneeIds as string[]) {
            await prisma.assignmentFrequency.upsert({
                where: {
                    assignerId_assigneeId_workspaceId: {
                        assignerId: session.user.id,
                        assigneeId,
                        workspaceId: task.workspaceId,
                    },
                },
                update: {
                    count: { increment: 1 },
                    lastAssignedAt: new Date(),
                },
                create: {
                    assignerId: session.user.id,
                    assigneeId,
                    workspaceId: task.workspaceId,
                },
            });
        }
    }

    // Audit log
    await prisma.auditLog.create({
        data: {
            action: "MODIFIED",
            entity: "Task",
            entityId: id,
            userId: session.user.id,
            taskId: id,
            details: JSON.stringify(body),
        },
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
        include: { assignments: true },
    });
    if (!task || task.deletedAt) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Check permissions
    const membership = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: { userId: session.user.id, workspaceId: task.workspaceId },
        },
    });

    if (!membership) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const isAdmin = membership.role === "ADMIN";
    const isAssigned = task.assignments.some(a => a.userId === session.user.id);

    if (!isAdmin && !isAssigned) {
        return NextResponse.json({ error: "Only admins or assigned members can delete" }, { status: 403 });
    }

    // Soft delete
    await prisma.task.update({
        where: { id },
        data: { deletedAt: new Date() },
    });

    // Also soft-delete subtasks
    await prisma.task.updateMany({
        where: { parentId: id },
        data: { deletedAt: new Date() },
    });

    // Audit log
    await prisma.auditLog.create({
        data: {
            action: "DELETED",
            entity: "Task",
            entityId: id,
            userId: session.user.id,
            taskId: id,
            details: JSON.stringify({ title: task.title }),
        },
    });

    return NextResponse.json({ message: "Task deleted" });
}
