"use client";

import React, { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

interface Workspace {
    id: string;
    name: string;
    inviteCode: string;
    ownerId: string;
    _count: { tasks: number };
    currentUserRole?: "ADMIN" | "MEMBER";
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
    const [showNewWs, setShowNewWs] = useState(false);
    const [newWsName, setNewWsName] = useState("");
    const [showJoin, setShowJoin] = useState(false);
    const [joinCode, setJoinCode] = useState("");
    const [joinError, setJoinError] = useState("");
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [collapsed, setCollapsed] = useState(false);

    const fetchWorkspaces = async () => {
        const res = await fetch("/api/workspaces");
        if (res.ok) {
            const data: Workspace[] = await res.json();
            const accepted = data.filter(
                (w) => w.currentUserStatus === "ACCEPTED"
            );

            setWorkspaces(accepted);

            // Auto-select first workspace if none selected
            if (
                (!activeWorkspaceId ||
                    !accepted.find((w) => w.id === activeWorkspaceId)) &&
                accepted.length > 0
            ) {
                onWorkspaceChange(accepted[0].id);
            } else if (accepted.length === 0) {
                onWorkspaceChange("");
            }
        }
    };

    useEffect(() => {
        fetchWorkspaces();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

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

    const handleJoinWorkspace = async (e: React.FormEvent) => {
        e.preventDefault();
        setJoinError("");
        if (!joinCode.trim()) return;

        const res = await fetch("/api/workspaces/join", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ inviteCode: joinCode.trim() }),
        });

        const data = await res.json();

        if (res.ok) {
            setJoinCode("");
            setShowJoin(false);
            fetchWorkspaces();
        } else {
            setJoinError(data.error || "Failed to join workspace");
        }
    };

    const handleCopyInviteCode = (ws: Workspace) => {
        navigator.clipboard.writeText(ws.inviteCode);
        setCopiedId(ws.id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const handleWorkspaceClick = (wsId: string) => {
        onWorkspaceChange(wsId);
        const params = new URLSearchParams(searchParams.toString());
        params.set("ws", wsId);
        router.push(`/dashboard?${params.toString()}`);
    };

    const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);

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
                    {/* Workspaces */}
                    <div style={sidebarStyles.section}>
                        <div style={sidebarStyles.sectionHeader}>
                            <span style={sidebarStyles.sectionTitle}>
                                Workspaces
                            </span>
                            <div
                                style={{
                                    display: "flex",
                                    gap: "0.25rem",
                                }}
                            >
                                <button
                                    onClick={() => {
                                        setShowJoin(!showJoin);
                                        setShowNewWs(false);
                                    }}
                                    style={sidebarStyles.addBtn}
                                    title="Join workspace"
                                >
                                    <svg
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#6B7280"
                                        strokeWidth="2"
                                    >
                                        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                                        <polyline points="10 17 15 12 10 7" />
                                        <line
                                            x1="15"
                                            y1="12"
                                            x2="3"
                                            y2="12"
                                        />
                                    </svg>
                                </button>
                                <button
                                    onClick={() => {
                                        setShowNewWs(!showNewWs);
                                        setShowJoin(false);
                                    }}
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
                        </div>

                        {/* Join Workspace Form */}
                        {showJoin && (
                            <div style={{ marginBottom: "0.5rem" }}>
                                <form
                                    onSubmit={handleJoinWorkspace}
                                    style={sidebarStyles.newWsForm}
                                >
                                    <input
                                        value={joinCode}
                                        onChange={(e) =>
                                            setJoinCode(e.target.value)
                                        }
                                        placeholder="Paste invite code"
                                        style={sidebarStyles.newWsInput}
                                        autoFocus
                                    />
                                    <button
                                        type="submit"
                                        style={{
                                            ...sidebarStyles.newWsSubmit,
                                            background: "#2D8A4E",
                                        }}
                                    >
                                        Join
                                    </button>
                                </form>
                                {joinError && (
                                    <div
                                        style={{
                                            fontSize: "0.6875rem",
                                            color: "#D93025",
                                            padding: "0.25rem 0.5rem",
                                        }}
                                    >
                                        {joinError}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Create Workspace Form */}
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
                                <div key={ws.id}>
                                    <button
                                        onClick={() =>
                                            handleWorkspaceClick(ws.id)
                                        }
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
                                            {ws.name
                                                .charAt(0)
                                                .toUpperCase()}
                                        </span>
                                        <span style={sidebarStyles.wsName}>
                                            {ws.name}
                                        </span>
                                        <span style={sidebarStyles.wsCount}>
                                            {ws._count.tasks}
                                        </span>
                                    </button>
                                    {/* Invite code row for active workspace admin */}
                                    {activeWorkspaceId === ws.id &&
                                        ws.currentUserRole === "ADMIN" && (
                                            <div
                                                style={
                                                    sidebarStyles.inviteCodeRow
                                                }
                                            >
                                                <span
                                                    style={
                                                        sidebarStyles.inviteLabel
                                                    }
                                                >
                                                    Invite:
                                                </span>
                                                <code
                                                    style={
                                                        sidebarStyles.inviteCode
                                                    }
                                                >
                                                    {ws.inviteCode.slice(0, 12)}
                                                    ...
                                                </code>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleCopyInviteCode(
                                                            ws
                                                        );
                                                    }}
                                                    style={
                                                        sidebarStyles.copyBtn
                                                    }
                                                    title="Copy invite code"
                                                >
                                                    {copiedId === ws.id
                                                        ? "✓"
                                                        : "📋"}
                                                </button>
                                            </div>
                                        )}
                                </div>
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

                    {/* Active workspace info */}
                    {activeWs && (
                        <div
                            style={{
                                padding: "0 0.75rem",
                                marginBottom: "0.5rem",
                            }}
                        >
                            <div style={sidebarStyles.wsInfoCard}>
                                <div
                                    style={{
                                        fontSize: "0.6875rem",
                                        color: "#6B7280",
                                        fontWeight: 600,
                                        textTransform: "uppercase",
                                        letterSpacing: "0.05em",
                                        marginBottom: "0.25rem",
                                    }}
                                >
                                    Your Role
                                </div>
                                <span
                                    style={{
                                        fontSize: "0.75rem",
                                        fontWeight: 600,
                                        color:
                                            activeWs.currentUserRole ===
                                            "ADMIN"
                                                ? "#0056D2"
                                                : "#6B7280",
                                        background:
                                            activeWs.currentUserRole ===
                                            "ADMIN"
                                                ? "#E8F0FE"
                                                : "#F3F4F6",
                                        padding: "0.125rem 0.5rem",
                                        borderRadius: 10,
                                    }}
                                >
                                    {activeWs.currentUserRole}
                                </span>
                            </div>
                        </div>
                    )}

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
                            onClick={() =>
                                signOut({ callbackUrl: "/login" })
                            }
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
    inviteCodeRow: {
        display: "flex",
        alignItems: "center",
        gap: "0.375rem",
        padding: "0.25rem 0.5rem 0.25rem 2.25rem",
        fontSize: "0.6875rem",
    },
    inviteLabel: {
        color: "#9CA3AF",
        fontWeight: 500,
    },
    inviteCode: {
        color: "#6B7280",
        background: "#E5E7EB",
        padding: "0.125rem 0.375rem",
        borderRadius: 4,
        fontSize: "0.625rem",
        fontFamily: "monospace",
    },
    copyBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 0,
        fontSize: "0.6875rem",
        lineHeight: 1,
    },
    wsInfoCard: {
        background: "#fff",
        border: "1px solid #E5E7EB",
        borderRadius: "0.5rem",
        padding: "0.5rem 0.75rem",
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
};
