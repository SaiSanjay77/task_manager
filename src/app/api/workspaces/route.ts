import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/workspaces — list user's workspaces
export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const workspaces = await prisma.workspace.findMany({
        where: {
            members: { some: { userId: session.user.id } },
        },
        include: {
            members: {
                include: { user: { select: { id: true, username: true, email: true } } },
            },
            _count: { select: { tasks: true } },
        },
        orderBy: { createdAt: "desc" },
    });

    // Map over workspaces to extract the current user's membership status for the frontend
    const mapped = workspaces.map((ws) => {
        const userMembership = ws.members.find((m) => m.userId === session.user.id);
        return {
            ...ws,
            currentUserStatus: userMembership?.status || "PENDING",
        };
    });

    return NextResponse.json(mapped);
}

// POST /api/workspaces — create a new workspace
export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
        return NextResponse.json({ error: "Workspace name is required" }, { status: 400 });
    }

    const workspace = await prisma.workspace.create({
        data: {
            name: name.trim(),
            ownerId: session.user.id,
            members: {
                create: {
                    userId: session.user.id,
                    role: "ADMIN",
                    status: "ACCEPTED",
                },
            },
        },
        include: {
            members: {
                include: { user: { select: { id: true, username: true, email: true } } },
            },
        },
    });

    return NextResponse.json(workspace, { status: 201 });
}
