import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/invitations — list current user's pending invitations (inbox)
export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const invitations = await prisma.invitation.findMany({
        where: {
            inviteeId: session.user.id,
            status: "PENDING",
        },
        include: {
            workspace: {
                select: { id: true, name: true },
            },
            inviter: {
                select: { id: true, username: true, email: true },
            },
        },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(invitations);
}
