import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/users/find?q=email_or_username — global user search for inviting
export async function GET(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || "";

    if (query.length < 2) {
        return NextResponse.json([]);
    }

    const users = await prisma.user.findMany({
        where: {
            id: { not: session.user.id },
            OR: [
                {
                    username: {
                        contains: query,
                        mode: "insensitive" as const,
                    },
                },
                {
                    email: {
                        contains: query,
                        mode: "insensitive" as const,
                    },
                },
            ],
        },
        select: { id: true, username: true, email: true },
        take: 10,
    });

    return NextResponse.json(users);
}
