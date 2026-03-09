import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(request: NextRequest) {
    const token = await getToken({ 
        req: request,
        secret: process.env.NEXTAUTH_SECRET 
    });
    const { pathname } = request.nextUrl;

    // Public routes
    const publicPaths = ["/login", "/register", "/api/auth"];
    const isPublic = publicPaths.some((p) => pathname.startsWith(p));

    if (isPublic) {
        // Redirect authenticated users away from login/register
        if (token && (pathname === "/login" || pathname === "/register")) {
            return NextResponse.redirect(new URL("/dashboard", request.url));
        }
        return NextResponse.next();
    }

    // Protect all other routes
    if (!token) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("callbackUrl", request.url);
        return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/dashboard/:path*",
        "/login",
        "/register",
        "/api/tasks/:path*",
        "/api/workspaces/:path*",
        "/api/users/:path*",
        "/api/invitations/:path*",
    ],
};
