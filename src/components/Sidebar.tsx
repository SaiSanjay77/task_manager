"use client";

import React, { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

interface Workspace {
    id: string;
    name: string;
    _count: { tasks: number };
    currentUserStatus?: "PENDING" | "ACCEPTED";
}

interface SidebarProps {
    activeWorkspaceId: string | null;
    onWorkspaceChange: (id: string) => void;
}

export default function Sidebar({
    activeWorkspaceId,
    onWorkspaceChange,
}: SidebarProps) {
    const { data: session } = useSession();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
    const [pendingInvites, setPendingInvites] = useState<Workspace[]>([]);
    const [showNewWs, setShowNewWs] = useState(false);
    const [newWsName, setNewWsName] = useState("");
    const [collapsed, setCollapsed] = useState(false);

    useEffect(() => {
        fetchWorkspaces();
    }, []);

    const fetchWorkspaces = async () => {
        const res = await fetch("/api/workspaces");
        if (res.ok) {
            const data: Workspace[] = await res.json();
            const accepted = data.filter((w) => w.currentUserStatus === "ACCEPTED");
            const pending = data.filter((w) => w.currentUserStatus === "PENDING");

            setWorkspaces(accepted);
            setPendingInvites(pending);

            // Auto-select first workspace if none selected or if active one is no longer in accepted
            if ((!activeWorkspaceId || !accepted.find(w => w.id === activeWorkspaceId)) && accepted.length > 0) {
                onWorkspaceChange(accepted[0].id);
            } else if (accepted.length === 0) {
                // If they have no accepted workspaces, clear active
                onWorkspaceChange("");
            }
        }
    };

    const handleCreateWorkspace = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newWsName.trim()) return;

        const res = await fetch("/api/workspaces", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: newWsName.trim() }),
        });

        if (res.ok) {
            setNewWsName("");
            setShowNewWs(false);
            fetchWorkspaces();
        }
    };

    const handleInviteAction = async (workspaceId: string, action: "ACCEPT" | "REJECT") => {
        if (!session?.user?.id) return;

        try {
            const method = action === "ACCEPT" ? "PATCH" : "DELETE";
            const res = await fetch(`/api/workspaces/${workspaceId}/members/${session.user.id}`, {
                method,
                headers: { "Content-Type": "application/json" },
                body: action === "ACCEPT" ? JSON.stringify({ status: "ACCEPTED" }) : undefined,
            });

            if (res.ok) {
                fetchWorkspaces(); // Refresh the lists
            }
        } catch (e) {
            console.error("Failed to action invite:", e);
        }
    };

    const handleWorkspaceClick = (wsId: string) => {
        onWorkspaceChange(wsId);
        const params = new URLSearchParams(searchParams.toString());
        params.set("ws", wsId);
        router.push(`/dashboard?${params.toString()}`);
    };

    return (
        <aside
            style={{
                ...sidebarStyles.container,
                width: collapsed ? 60 : 260,
            }}
        >
            {/* Top: Logo & Collapse */}
            <div style={sidebarStyles.topBar}>
                {!collapsed && (
                    <div style={sidebarStyles.brand}>
                        <svg
                            width="24"
                            height="24"
                            viewBox="0 0 32 32"
                            fill="none"
                        >
                            <rect
                                width="32"
                                height="32"
                                rx="8"
                                fill="#0056D2"
                            />
                            <path
                                d="M10 16L14 20L22 12"
                                stroke="white"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                        <span style={sidebarStyles.brandText}>TaskFlow</span>
                    </div>
                )}
                <button
                    onClick={() => setCollapsed(!collapsed)}
                    style={sidebarStyles.collapseBtn}
                    title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#6B7280"
                        strokeWidth="2"
                    >
                        {collapsed ? (
                            <path d="M9 18l6-6-6-6" />
                        ) : (
                            <path d="M15 18l-6-6 6-6" />
                        )}
                    </svg>
                </button>
            </div>

            {!collapsed && (
                <>
                    {/* Pending Invites */}
                    {pendingInvites.length > 0 && (
                        <div style={sidebarStyles.section}>
                            <div style={sidebarStyles.sectionHeader}>
                                <span style={sidebarStyles.sectionTitle}>
                                    Pending Invites
                                </span>
                            </div>
                            <div style={sidebarStyles.wsList}>
                                {pendingInvites.map((ws) => (
                                    <div
                                        key={ws.id}
                                        style={{
                                            ...sidebarStyles.wsItem,
                                            background: "#FFF4E5",
                                            color: "#B05D00",
                                            fontWeight: 500,
                                            flexDirection: "column",
                                            alignItems: "stretch",
                                            padding: "0.5rem",
                                            gap: "0.5rem"
                                        }}
                                    >
                                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                                            <span style={{ ...sidebarStyles.wsIcon, background: "#E57B00" }}>
                                                {ws.name.charAt(0).toUpperCase()}
                                            </span>
                                            <span style={sidebarStyles.wsName}>
                                                {ws.name}
                                            </span>
                                        </div>
                                        <div style={{ display: "flex", gap: "0.25rem" }}>
                                            <button
                                                onClick={() => handleInviteAction(ws.id, "ACCEPT")}
                                                style={sidebarStyles.acceptBtn}
                                            >
                                                Accept
                                            </button>
                                            <button
                                                onClick={() => handleInviteAction(ws.id, "REJECT")}
                                                style={sidebarStyles.rejectBtn}
                                            >
                                                Reject
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Workspaces */}
                    <div style={sidebarStyles.section}>
                        <div style={sidebarStyles.sectionHeader}>
                            <span style={sidebarStyles.sectionTitle}>
                                Workspaces
                            </span>
                            <button
                                onClick={() => setShowNewWs(!showNewWs)}
                                style={sidebarStyles.addBtn}
                                title="New workspace"
                            >
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#6B7280"
                                    strokeWidth="2"
                                >
                                    <path d="M12 5v14M5 12h14" />
                                </svg>
                            </button>
                        </div>

                        {showNewWs && (
                            <form
                                onSubmit={handleCreateWorkspace}
                                style={sidebarStyles.newWsForm}
                            >
                                <input
                                    value={newWsName}
                                    onChange={(e) =>
                                        setNewWsName(e.target.value)
                                    }
                                    placeholder="Workspace name"
                                    style={sidebarStyles.newWsInput}
                                    autoFocus
                                />
                                <button
                                    type="submit"
                                    style={sidebarStyles.newWsSubmit}
                                >
                                    Add
                                </button>
                            </form>
                        )}

                        <div style={sidebarStyles.wsList}>
                            {workspaces.map((ws) => (
                                <button
                                    key={ws.id}
                                    onClick={() => handleWorkspaceClick(ws.id)}
                                    style={{
                                        ...sidebarStyles.wsItem,
                                        background:
                                            activeWorkspaceId === ws.id
                                                ? "#E8F0FE"
                                                : "transparent",
                                        color:
                                            activeWorkspaceId === ws.id
                                                ? "#0056D2"
                                                : "#1A1A2E",
                                        fontWeight:
                                            activeWorkspaceId === ws.id
                                                ? 600
                                                : 400,
                                    }}
                                >
                                    <span style={sidebarStyles.wsIcon}>
                                        {ws.name.charAt(0).toUpperCase()}
                                    </span>
                                    <span style={sidebarStyles.wsName}>
                                        {ws.name}
                                    </span>
                                    <span style={sidebarStyles.wsCount}>
                                        {ws._count.tasks}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Navigation */}
                    <div style={sidebarStyles.section}>
                        <button
                            onClick={() => {
                                const params = new URLSearchParams(
                                    searchParams.toString()
                                );
                                if (activeWorkspaceId)
                                    params.set("ws", activeWorkspaceId);
                                router.push(
                                    `/dashboard/workspace?${params.toString()}`
                                );
                            }}
                            style={sidebarStyles.navItem}
                        >
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#6B7280"
                                strokeWidth="2"
                            >
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                            </svg>
                            <span>Workspace Settings</span>
                        </button>
                    </div>

                    {/* User */}
                    <div style={sidebarStyles.userSection}>
                        <div style={sidebarStyles.userInfo}>
                            <div style={sidebarStyles.avatar}>
                                {session?.user?.name
                                    ?.charAt(0)
                                    .toUpperCase() || "U"}
                            </div>
                            <div style={sidebarStyles.userMeta}>
                                <span style={sidebarStyles.userName}>
                                    {session?.user?.name || "User"}
                                </span>
                                <span style={sidebarStyles.userEmail}>
                                    {session?.user?.email || ""}
                                </span>
                            </div>
                        </div>
                        <button
                            onClick={() => signOut({ callbackUrl: "/login" })}
                            style={sidebarStyles.signOutBtn}
                            title="Sign out"
                        >
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#6B7280"
                                strokeWidth="2"
                            >
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                <polyline points="16 17 21 12 16 7" />
                                <line x1="21" y1="12" x2="9" y2="12" />
                            </svg>
                        </button>
                    </div>
                </>
            )}
        </aside>
    );
}

const sidebarStyles: Record<string, React.CSSProperties> = {
    container: {
        height: "100vh",
        background: "#F5F7F8",
        borderRight: "1px solid #E5E7EB",
        display: "flex",
        flexDirection: "column",
        transition: "width 0.2s ease",
        overflow: "hidden",
        flexShrink: 0,
    },
    topBar: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "1rem",
        borderBottom: "1px solid #E5E7EB",
        minHeight: 56,
    },
    brand: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
    },
    brandText: {
        fontSize: "1.125rem",
        fontWeight: 700,
        color: "#1A1A2E",
    },
    collapseBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 4,
        borderRadius: 4,
        display: "flex",
        alignItems: "center",
    },
    section: {
        padding: "0.75rem",
    },
    sectionHeader: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: "0.5rem",
        paddingLeft: "0.5rem",
    },
    sectionTitle: {
        fontSize: "0.6875rem",
        fontWeight: 700,
        textTransform: "uppercase" as const,
        letterSpacing: "0.05em",
        color: "#6B7280",
    },
    addBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 2,
        borderRadius: 4,
        display: "flex",
    },
    newWsForm: {
        display: "flex",
        gap: "0.25rem",
        marginBottom: "0.5rem",
    },
    newWsInput: {
        flex: 1,
        padding: "0.375rem 0.5rem",
        borderRadius: "0.375rem",
        border: "1px solid #E5E7EB",
        fontSize: "0.8125rem",
        outline: "none",
    },
    newWsSubmit: {
        padding: "0.375rem 0.75rem",
        background: "#0056D2",
        color: "#fff",
        border: "none",
        borderRadius: "0.375rem",
        fontSize: "0.8125rem",
        fontWeight: 600,
        cursor: "pointer",
    },
    wsList: {
        display: "flex",
        flexDirection: "column" as const,
        gap: 2,
    },
    wsItem: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        padding: "0.5rem",
        border: "none",
        borderRadius: "0.375rem",
        cursor: "pointer",
        fontSize: "0.875rem",
        width: "100%",
        textAlign: "left" as const,
        transition: "background 0.15s",
    },
    wsIcon: {
        width: 24,
        height: 24,
        borderRadius: 6,
        background: "#0056D2",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "0.75rem",
        fontWeight: 700,
        flexShrink: 0,
    },
    wsName: {
        flex: 1,
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap" as const,
    },
    wsCount: {
        fontSize: "0.75rem",
        color: "#6B7280",
        background: "#E5E7EB",
        padding: "0 0.375rem",
        borderRadius: 10,
        minWidth: 20,
        textAlign: "center" as const,
    },
    navItem: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        padding: "0.5rem",
        border: "none",
        background: "transparent",
        borderRadius: "0.375rem",
        cursor: "pointer",
        fontSize: "0.875rem",
        color: "#1A1A2E",
        width: "100%",
        textAlign: "left" as const,
    },
    userSection: {
        marginTop: "auto",
        padding: "0.75rem",
        borderTop: "1px solid #E5E7EB",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
    },
    userInfo: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        overflow: "hidden",
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: "50%",
        background: "#0056D2",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "0.8125rem",
        fontWeight: 700,
        flexShrink: 0,
    },
    userMeta: {
        display: "flex",
        flexDirection: "column" as const,
        overflow: "hidden",
    },
    userName: {
        fontSize: "0.8125rem",
        fontWeight: 600,
        color: "#1A1A2E",
        whiteSpace: "nowrap" as const,
        overflow: "hidden",
        textOverflow: "ellipsis",
    },
    userEmail: {
        fontSize: "0.6875rem",
        color: "#6B7280",
        whiteSpace: "nowrap" as const,
        overflow: "hidden",
        textOverflow: "ellipsis",
    },
    signOutBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 4,
        borderRadius: 4,
        display: "flex",
        flexShrink: 0,
    },
    acceptBtn: {
        flex: 1,
        padding: "0.375rem 0",
        background: "#2D8A4E",
        color: "#fff",
        border: "none",
        borderRadius: "0.375rem",
        fontSize: "0.75rem",
        fontWeight: 600,
        cursor: "pointer",
        textAlign: "center" as const,
    },
    rejectBtn: {
        flex: 1,
        padding: "0.375rem 0",
        background: "transparent",
        color: "#D93025",
        border: "1px solid #D93025",
        borderRadius: "0.375rem",
        fontSize: "0.75rem",
        fontWeight: 600,
        cursor: "pointer",
        textAlign: "center" as const,
    },
};
