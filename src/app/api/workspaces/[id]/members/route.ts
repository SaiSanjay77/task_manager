import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST /api/workspaces/[id]/members — invite a user to workspace (creates Invitation)
export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: workspaceId } = await params;

    // Verify requester is ADMIN of the workspace
    const membership = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: session.user.id,
                workspaceId,
            },
        },
    });

    if (!membership || membership.role !== "ADMIN") {
        return NextResponse.json(
            { error: "Only admins can invite members" },
            { status: 403 }
        );
    }

    const body = await request.json();
    const { userId } = body;

    if (!userId) {
        return NextResponse.json(
            { error: "userId is required" },
            { status: 400 }
        );
    }

    // Check if user exists
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        return NextResponse.json(
            { error: "User not found" },
            { status: 404 }
        );
    }

    // Check if already a member
    const existing = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: { userId, workspaceId },
        },
    });

    if (existing && existing.status === "ACTIVE") {
        return NextResponse.json(
            { error: "User is already a member" },
            { status: 409 }
        );
    }

    // Check if there's already a pending invitation
    const existingInvite = await prisma.invitation.findUnique({
        where: {
            workspaceId_inviteeId: { workspaceId, inviteeId: userId },
        },
    });

    if (existingInvite && existingInvite.status === "PENDING") {
        return NextResponse.json(
            { error: "An invitation is already pending for this user" },
            { status: 409 }
        );
    }

    // Create or update the invitation
    const invitation = await prisma.invitation.upsert({
        where: {
            workspaceId_inviteeId: { workspaceId, inviteeId: userId },
        },
        update: {
            status: "PENDING",
            inviterId: session.user.id,
            createdAt: new Date(),
        },
        create: {
            workspaceId,
            inviterId: session.user.id,
            inviteeId: userId,
            status: "PENDING",
        },
        include: {
            invitee: {
                select: { id: true, username: true, email: true },
            },
        },
    });

    return NextResponse.json(invitation, { status: 201 });
}
