import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST /api/workspaces/join — join a workspace via invite code
export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { inviteCode } = body;

    if (!inviteCode || typeof inviteCode !== "string") {
        return NextResponse.json(
            { error: "inviteCode is required" },
            { status: 400 }
        );
    }

    // Find workspace by invite code
    const workspace = await prisma.workspace.findUnique({
        where: { inviteCode: inviteCode.trim() },
    });

    if (!workspace) {
        return NextResponse.json(
            { error: "Invalid invite code. No workspace found." },
            { status: 404 }
        );
    }

    // Check if user is already a member
    const existingMembership = await prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: session.user.id,
                workspaceId: workspace.id,
            },
        },
    });

    if (existingMembership) {
        return NextResponse.json(
            { error: "You are already a member of this workspace" },
            { status: 409 }
        );
    }

    // Add user as MEMBER
    const member = await prisma.workspaceMember.create({
        data: {
            userId: session.user.id,
            workspaceId: workspace.id,
            role: "MEMBER",
            status: "ACCEPTED",
        },
    });

    // Return workspace info
    const fullWorkspace = await prisma.workspace.findUnique({
        where: { id: workspace.id },
        include: {
            members: {
                include: {
                    user: {
                        select: { id: true, username: true, email: true },
                    },
                },
            },
            _count: { select: { tasks: true } },
        },
    });

    return NextResponse.json(
        { workspace: fullWorkspace, membership: member },
        { status: 201 }
    );
}
