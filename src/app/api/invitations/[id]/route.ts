import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// PATCH /api/invitations/[id] — accept or decline an invitation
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
    const { action } = body; // "accept" or "decline"

    if (!action || !["accept", "decline"].includes(action)) {
        return NextResponse.json(
            { error: 'action must be "accept" or "decline"' },
            { status: 400 }
        );
    }

    // Find the invitation
    const invitation = await prisma.invitation.findUnique({
        where: { id },
    });

    if (!invitation) {
        return NextResponse.json(
            { error: "Invitation not found" },
            { status: 404 }
        );
    }

    // Only the invitee can respond
    if (invitation.inviteeId !== session.user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (invitation.status !== "PENDING") {
        return NextResponse.json(
            { error: "Invitation has already been responded to" },
            { status: 409 }
        );
    }

    if (action === "accept") {
        // Accept: create workspace member + update invitation
        await prisma.$transaction(async (tx) => {
            await tx.invitation.update({
                where: { id },
                data: { status: "ACCEPTED" },
            });

            // Create membership with ACTIVE status
            await tx.workspaceMember.upsert({
                where: {
                    userId_workspaceId: {
                        userId: session.user.id,
                        workspaceId: invitation.workspaceId,
                    },
                },
                update: { status: "ACTIVE" },
                create: {
                    userId: session.user.id,
                    workspaceId: invitation.workspaceId,
                    role: "MEMBER",
                    status: "ACTIVE",
                },
            });
        });

        return NextResponse.json({ message: "Invitation accepted" });
    } else {
        // Decline: just update invitation status
        await prisma.invitation.update({
            where: { id },
            data: { status: "DECLINED" },
        });

        return NextResponse.json({ message: "Invitation declined" });
    }
}
