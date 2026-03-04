import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// PATCH /api/workspaces/[id]/members/[userId] — accept/update membership
export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string; userId: string }> }
) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: workspaceId, userId } = await params;

    // A user can only accept their OWN invitation
    // Or an ADMIN could theoretically update a role, but for this specific request
    // we just need the user to be able to accept it.
    if (session.user.id !== userId) {
        // As a fallback, check if they are an admin trying to change roles
        const membership = await prisma.workspaceMember.findUnique({
            where: { userId_workspaceId: { userId: session.user.id, workspaceId } },
        });

        if (!membership || membership.role !== "ADMIN") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
    }

    const body = await request.json();
    const { status, role } = body;

    const dataToUpdate: any = {};
    if (status) dataToUpdate.status = status;
    if (role && session.user.id !== userId) dataToUpdate.role = role; // only admins can change role

    try {
        const member = await prisma.workspaceMember.update({
            where: {
                userId_workspaceId: { userId, workspaceId },
            },
            data: dataToUpdate,
            include: {
                user: { select: { id: true, username: true, email: true } },
            },
        });
        return NextResponse.json(member);
    } catch {
        return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }
}

// DELETE /api/workspaces/[id]/members/[userId] — reject invite / remove member
export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string; userId: string }> }
) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: workspaceId, userId } = await params;

    // A user can reject their own invitation (remove themselves)
    // OR an ADMIN can remove someone
    if (session.user.id !== userId) {
        const membership = await prisma.workspaceMember.findUnique({
            where: { userId_workspaceId: { userId: session.user.id, workspaceId } },
        });

        if (!membership || membership.role !== "ADMIN") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
    }

    try {
        await prisma.workspaceMember.delete({
            where: {
                userId_workspaceId: { userId, workspaceId },
            },
        });
        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }
}
