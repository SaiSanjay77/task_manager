import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST /api/workspaces/[id]/members — add member to workspace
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
        return NextResponse.json({ error: "Only admins can add members" }, { status: 403 });
    }

    const body = await request.json();
    const { userId, role = "MEMBER" } = body;

    if (!userId) {
        return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    // Check if user exists
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if already a member
    const existing = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: { userId, workspaceId },
        },
    });

    if (existing) {
        return NextResponse.json({ error: "User is already a member" }, { status: 409 });
    }

    const member = await prisma.workspaceMember.create({
        data: {
            userId,
            workspaceId,
            role: role === "ADMIN" ? "ADMIN" : "MEMBER",
        },
        include: {
            user: { select: { id: true, username: true, email: true } },
        },
    });

    return NextResponse.json(member, { status: 201 });
}
