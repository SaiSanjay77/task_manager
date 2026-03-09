"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

interface Workspace {
    id: string;
    name: string;
    inviteCode: string;
    ownerId: string;
    _count: { tasks: number };
    currentUserRole?: "ADMIN" | "MEMBER";
    currentUserStatus?: "INVITED" | "ACTIVE";
}



interface FoundUser {
    id: string;
    username: string;
    email: string;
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
    const [collapsed, setCollapsed] = useState(false);

    // Invite state (for admins)
    const [showInvite, setShowInvite] = useState(false);
    const [inviteQuery, setInviteQuery] = useState("");
    const [inviteResults, setInviteResults] = useState<FoundUser[]>([]);
    const [inviteSearching, setInviteSearching] = useState(false);
    const [inviteMessage, setInviteMessage] = useState("");
    const debounceRef = useRef<NodeJS.Timeout | null>(null);

    const fetchWorkspaces = async () => {
        const res = await fetch("/api/workspaces");
        if (res.ok) {
            const data: Workspace[] = await res.json();
            const active = data.filter(
                (w) => w.currentUserStatus === "ACTIVE"
            );

            setWorkspaces(active);

            // Auto-select first workspace if none selected
            if (
                (!activeWorkspaceId ||
                    !active.find((w) => w.id === activeWorkspaceId)) &&
                active.length > 0
            ) {
                onWorkspaceChange(active[0].id);
            } else if (active.length === 0) {
                onWorkspaceChange("");
            }
        }
    };
    useEffect(() => {
        fetchWorkspaces();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Invite user search
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (inviteQuery.length < 2) {
            setInviteResults([]);
            return;
        }
        debounceRef.current = setTimeout(async () => {
            setInviteSearching(true);
            try {
                const res = await fetch(
                    `/api/users/find?q=${encodeURIComponent(inviteQuery)}`
                );
                if (res.ok) {
                    setInviteResults(await res.json());
                }
            } catch {
                // silently fail
            } finally {
                setInviteSearching(false);
            }
        }, 300);
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [inviteQuery]);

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

    const handleInviteUser = async (userId: string) => {
        if (!activeWorkspaceId) return;
        setInviteMessage("");

        const res = await fetch(
            `/api/workspaces/${activeWorkspaceId}/members`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId }),
            }
        );

        const data = await res.json();
        if (res.ok) {
            setInviteMessage("Invitation sent!");
            setInviteQuery("");
            setInviteResults([]);
            setTimeout(() => setInviteMessage(""), 3000);
        } else {
            setInviteMessage(data.error || "Failed to send invite");
        }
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
                width: collapsed ? 60 : 280,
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
                            <button
                                onClick={() => {
                                    setShowNewWs(!showNewWs);
                                    setShowInvite(false);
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
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Navigation */}
                    <div style={sidebarStyles.section}>
                        {/* Invite Users — Admin only */}
                        {activeWs &&
                            activeWs.currentUserRole === "ADMIN" && (
                                <>
                                    <button
                                        onClick={() => {
                                            setShowInvite(!showInvite);
                                            setShowNewWs(false);
                                            setInviteMessage("");
                                        }}
                                        style={{
                                            ...sidebarStyles.navItem,
                                            background: showInvite
                                                ? "#E8F0FE"
                                                : "transparent",
                                        }}
                                    >
                                        <svg
                                            width="18"
                                            height="18"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke={
                                                showInvite
                                                    ? "#0056D2"
                                                    : "#6B7280"
                                            }
                                            strokeWidth="2"
                                        >
                                            <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                                            <circle cx="8.5" cy="7" r="4" />
                                            <line
                                                x1="20"
                                                y1="8"
                                                x2="20"
                                                y2="14"
                                            />
                                            <line
                                                x1="23"
                                                y1="11"
                                                x2="17"
                                                y2="11"
                                            />
                                        </svg>
                                        <span>Invite Users</span>
                                    </button>

                                    {showInvite && (
                                        <div style={sidebarStyles.panel}>
                                            <input
                                                value={inviteQuery}
                                                onChange={(e) =>
                                                    setInviteQuery(
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Search by email or username..."
                                                style={
                                                    sidebarStyles.inviteInput
                                                }
                                                autoFocus
                                            />
                                            {inviteMessage && (
                                                <div
                                                    style={{
                                                        fontSize: "0.75rem",
                                                        padding:
                                                            "0.25rem 0.5rem",
                                                        color: inviteMessage.includes(
                                                            "sent"
                                                        )
                                                            ? "#2D8A4E"
                                                            : "#D93025",
                                                    }}
                                                >
                                                    {inviteMessage}
                                                </div>
                                            )}
                                            {inviteSearching && (
                                                <div
                                                    style={
                                                        sidebarStyles.panelEmpty
                                                    }
                                                >
                                                    Searching...
                                                </div>
                                            )}
                                            {!inviteSearching &&
                                                inviteQuery.length >= 2 &&
                                                inviteResults.length ===
                                                    0 && (
                                                    <div
                                                        style={
                                                            sidebarStyles.panelEmpty
                                                        }
                                                    >
                                                        No users found
                                                    </div>
                                                )}
                                            {!inviteSearching &&
                                                inviteResults.map((user) => (
                                                    <button
                                                        key={user.id}
                                                        onClick={() =>
                                                            handleInviteUser(
                                                                user.id
                                                            )
                                                        }
                                                        style={
                                                            sidebarStyles.inviteUserBtn
                                                        }
                                                    >
                                                        <span
                                                            style={
                                                                sidebarStyles.inviteUserAvatar
                                                            }
                                                        >
                                                            {user.username
                                                                .charAt(0)
                                                                .toUpperCase()}
                                                        </span>
                                                        <div
                                                            style={{
                                                                flex: 1,
                                                                minWidth: 0,
                                                            }}
                                                        >
                                                            <div
                                                                style={
                                                                    sidebarStyles.inviteUserName
                                                                }
                                                            >
                                                                {
                                                                    user.username
                                                                }
                                                            </div>
                                                            <div
                                                                style={
                                                                    sidebarStyles.inviteUserEmail
                                                                }
                                                            >
                                                                {user.email}
                                                            </div>
                                                        </div>
                                                        <span
                                                            style={
                                                                sidebarStyles.sendBadge
                                                            }
                                                        >
                                                            Invite
                                                        </span>
                                                    </button>
                                                ))}
                                        </div>
                                    )}
                                </>
                            )}

                        {/* History Link */}
                        <button
                            onClick={() => {
                                const params = new URLSearchParams(
                                    searchParams.toString()
                                );
                                if (activeWorkspaceId)
                                    params.set("ws", activeWorkspaceId);
                                router.push(
                                    `/dashboard/history?${params.toString()}`
                                );
                                setShowInvite(false);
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
                                <circle cx="12" cy="12" r="10" />
                                <polyline points="12 6 12 12 16 14" />
                            </svg>
                            <span>History</span>
                        </button>

                        {/* Workspace Settings Link */}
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
                                setShowInvite(false);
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
        transition: "background 0.15s",
    },
    badge: {
        marginLeft: "auto",
        fontSize: "0.6875rem",
        fontWeight: 700,
        color: "#fff",
        background: "#D93025",
        padding: "0 0.375rem",
        borderRadius: 10,
        minWidth: 18,
        textAlign: "center" as const,
        lineHeight: "18px",
    },
    panel: {
        margin: "0.25rem 0 0.5rem 0",
        padding: "0.5rem",
        background: "#fff",
        border: "1px solid #E5E7EB",
        borderRadius: "0.5rem",
        maxHeight: 280,
        overflowY: "auto" as const,
    },
    panelEmpty: {
        fontSize: "0.8125rem",
        color: "#9CA3AF",
        padding: "0.75rem",
        textAlign: "center" as const,
    },
    inviteInput: {
        width: "100%",
        padding: "0.5rem 0.625rem",
        border: "1.5px solid #E5E7EB",
        borderRadius: "0.375rem",
        fontSize: "0.8125rem",
        outline: "none",
        marginBottom: "0.25rem",
        boxSizing: "border-box" as const,
    },
    inviteUserBtn: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        width: "100%",
        padding: "0.375rem 0.5rem",
        border: "none",
        background: "transparent",
        cursor: "pointer",
        textAlign: "left" as const,
        borderRadius: "0.375rem",
        transition: "background 0.1s",
    },
    inviteUserAvatar: {
        width: 24,
        height: 24,
        borderRadius: "50%",
        background: "#0056D2",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "0.6875rem",
        fontWeight: 700,
        flexShrink: 0,
    },
    inviteUserName: {
        fontSize: "0.8125rem",
        fontWeight: 600,
        color: "#1A1A2E",
        whiteSpace: "nowrap" as const,
        overflow: "hidden",
        textOverflow: "ellipsis",
    },
    inviteUserEmail: {
        fontSize: "0.6875rem",
        color: "#9CA3AF",
        whiteSpace: "nowrap" as const,
        overflow: "hidden",
        textOverflow: "ellipsis",
    },
    sendBadge: {
        fontSize: "0.6875rem",
        fontWeight: 600,
        color: "#0056D2",
        background: "#E8F0FE",
        padding: "0.125rem 0.5rem",
        borderRadius: 10,
        flexShrink: 0,
    },
    wsInfoCard: {
        background: "#fff",
        border: "1px solid #E5E7EB",
        borderRadius: "0.5rem",
        padding: "0.5rem 0.75rem",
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
