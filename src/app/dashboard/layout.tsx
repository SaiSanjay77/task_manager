"use client";

import React, { Suspense } from "react";
import Sidebar from "@/components/Sidebar";
import { WorkspaceProvider, useWorkspace } from "@/components/WorkspaceContext";

import Navbar from "@/components/Navbar";

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
    const { activeWorkspaceId, setActiveWorkspaceId } = useWorkspace();

    return (
        <div style={layoutStyles.container}>
            <Sidebar
                activeWorkspaceId={activeWorkspaceId}
                onWorkspaceChange={setActiveWorkspaceId}
            />
            <main style={layoutStyles.main}>
                <Navbar />
                {children}
            </main>
        </div>
    );
}

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Suspense
            fallback={
                <div style={layoutStyles.loading}>Loading dashboard...</div>
            }
        >
            <WorkspaceProvider>
                <DashboardLayoutInner>{children}</DashboardLayoutInner>
            </WorkspaceProvider>
        </Suspense>
    );
}

const layoutStyles: Record<string, React.CSSProperties> = {
    container: {
        display: "flex",
        height: "100vh",
        overflow: "hidden",
    },
    main: {
        flex: 1,
        overflow: "auto",
        background: "#FAFBFC",
    },
    loading: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        fontSize: "1rem",
        color: "#6B7280",
    },
};
