"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useWorkspace } from "@/components/WorkspaceContext";

interface Member {
    id: string;
    userId: string;
    role: string;
    user: { id: string; username: string; email: string };
}

interface Workspace {
    id: string;
    name: string;
    members: Member[];
}

export default function WorkspacePage() {
    const { activeWorkspaceId } = useWorkspace();
    const [workspace, setWorkspace] = useState<Workspace | null>(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<
        { id: string; username: string; email: string }[]
    >([]);
    const [searching, setSearching] = useState(false);
    const [inviteError, setInviteError] = useState("");
    const [inviteSuccess, setInviteSuccess] = useState("");

    const fetchWorkspace = useCallback(async () => {
        if (!activeWorkspaceId) return;
        setLoading(true);
        try {
            const res = await fetch("/api/workspaces");
            if (res.ok) {
                const data = await res.json();
                const ws = data.find(
                    (w: Workspace) => w.id === activeWorkspaceId
                );
                setWorkspace(ws || null);
            }
        } catch {
            // silently fail
        } finally {
            setLoading(false);
        }
    }, [activeWorkspaceId]);

    useEffect(() => {
        fetchWorkspace();
    }, [fetchWorkspace]);

    const handleSearch = async () => {
        if (!searchQuery.trim() || !activeWorkspaceId) return;
        setSearching(true);
        try {
            const res = await fetch(
                `/api/users/search?q=${encodeURIComponent(searchQuery)}&workspaceId=${activeWorkspaceId}`
            );
            if (res.ok) {
                const data = await res.json();
                // Filter out users already in workspace
                const memberIds = new Set(
                    workspace?.members.map((m) => m.userId) || []
                );
                setSearchResults(
                    data
                        .filter(
                            (u: { id: string }) => !memberIds.has(u.id)
                        )
                        .map(
                            (u: {
                                id: string;
                                username: string;
                                email: string;
                            }) => ({
                                id: u.id,
                                username: u.username,
                                email: u.email,
                            })
                        )
                );
            }
        } catch {
            // silently fail
        } finally {
            setSearching(false);
        }
    };

    const handleInvite = async (userId: string) => {
        if (!activeWorkspaceId) return;
        setInviteError("");
        setInviteSuccess("");

        try {
            const res = await fetch(
                `/api/workspaces/${activeWorkspaceId}/members`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ userId, role: "MEMBER" }),
                }
            );

            if (res.ok) {
                setInviteSuccess("Member added successfully!");
                setSearchQuery("");
                setSearchResults([]);
                fetchWorkspace();
            } else {
                const data = await res.json();
                setInviteError(data.error || "Failed to invite");
            }
        } catch {
            setInviteError("Something went wrong");
        }
    };

    if (!activeWorkspaceId) {
        return (
            <div style={wsStyles.empty}>
                <span style={{ fontSize: "3rem" }}>🏢</span>
                <h2 style={wsStyles.emptyTitle}>No Workspace Selected</h2>
                <p style={wsStyles.emptyText}>
                    Select a workspace from the sidebar.
                </p>
            </div>
        );
    }

    if (loading) {
        return (
            <div style={wsStyles.loading}>
                <span>Loading workspace...</span>
            </div>
        );
    }

    return (
        <div style={wsStyles.page}>
            <h1 style={wsStyles.pageTitle}>Workspace Settings</h1>
            {workspace && (
                <p style={wsStyles.pageSubtitle}>{workspace.name}</p>
            )}

            {/* Members List */}
            <div style={wsStyles.section}>
                <h2 style={wsStyles.sectionTitle}>
                    Members ({workspace?.members.filter((m: any) => m.status === "ACCEPTED" || !m.status).length || 0})
                </h2>
                <div style={wsStyles.membersList}>
                    {workspace?.members.filter((m: any) => m.status === "ACCEPTED" || !m.status).map((m) => (
                        <div key={m.id} style={wsStyles.memberRow}>
                            <div style={wsStyles.memberAvatar}>
                                {m.user.username.charAt(0).toUpperCase()}
                            </div>
                            <div style={wsStyles.memberInfo}>
                                <span style={wsStyles.memberName}>
                                    {m.user.username}
                                </span>
                                <span style={wsStyles.memberEmail}>
                                    {m.user.email}
                                </span>
                            </div>
                            <span
                                style={{
                                    ...wsStyles.roleBadge,
                                    background:
                                        m.role === "ADMIN"
                                            ? "#E8F0FE"
                                            : "#F5F7F8",
                                    color:
                                        m.role === "ADMIN"
                                            ? "#0056D2"
                                            : "#6B7280",
                                }}
                            >
                                {m.role}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Invite Section */}
            <div style={wsStyles.section}>
                <h2 style={wsStyles.sectionTitle}>Invite Member</h2>

                {inviteError && (
                    <div style={wsStyles.errorMsg}>{inviteError}</div>
                )}
                {inviteSuccess && (
                    <div style={wsStyles.successMsg}>{inviteSuccess}</div>
                )}

                <div style={wsStyles.searchRow}>
                    <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                        placeholder="Search by username or email"
                        style={wsStyles.searchInput}
                    />
                    <button
                        onClick={handleSearch}
                        disabled={searching}
                        style={wsStyles.searchBtn}
                    >
                        {searching ? "Searching..." : "Search"}
                    </button>
                </div>

                {searchResults.length > 0 && (
                    <div style={wsStyles.resultsList}>
                        {searchResults.map((user) => (
                            <div key={user.id} style={wsStyles.resultRow}>
                                <div style={wsStyles.memberAvatar}>
                                    {user.username.charAt(0).toUpperCase()}
                                </div>
                                <div style={wsStyles.memberInfo}>
                                    <span style={wsStyles.memberName}>
                                        {user.username}
                                    </span>
                                    <span style={wsStyles.memberEmail}>
                                        {user.email}
                                    </span>
                                </div>
                                <button
                                    onClick={() => handleInvite(user.id)}
                                    style={wsStyles.inviteBtn}
                                >
                                    Invite
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

const wsStyles: Record<string, React.CSSProperties> = {
    page: {
        padding: "1.5rem 2rem",
        maxWidth: 640,
    },
    pageTitle: {
        fontSize: "1.5rem",
        fontWeight: 700,
        color: "#1A1A2E",
        margin: 0,
    },
    pageSubtitle: {
        fontSize: "0.875rem",
        color: "#6B7280",
        margin: "0.25rem 0 1.5rem",
    },
    section: {
        marginBottom: "2rem",
    },
    sectionTitle: {
        fontSize: "1rem",
        fontWeight: 700,
        color: "#1A1A2E",
        margin: "0 0 0.75rem",
    },
    membersList: {
        display: "flex",
        flexDirection: "column" as const,
        gap: "0.5rem",
    },
    memberRow: {
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        padding: "0.75rem",
        background: "#fff",
        borderRadius: "0.5rem",
        border: "1px solid #F0F0F0",
    },
    memberAvatar: {
        width: 36,
        height: 36,
        borderRadius: "50%",
        background: "#0056D2",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "0.875rem",
        fontWeight: 700,
        flexShrink: 0,
    },
    memberInfo: {
        flex: 1,
        display: "flex",
        flexDirection: "column" as const,
    },
    memberName: {
        fontWeight: 600,
        fontSize: "0.875rem",
        color: "#1A1A2E",
    },
    memberEmail: {
        fontSize: "0.75rem",
        color: "#6B7280",
    },
    roleBadge: {
        fontSize: "0.6875rem",
        fontWeight: 700,
        padding: "0.25rem 0.625rem",
        borderRadius: 10,
        textTransform: "uppercase" as const,
    },
    searchRow: {
        display: "flex",
        gap: "0.5rem",
        marginBottom: "0.75rem",
    },
    searchInput: {
        flex: 1,
        padding: "0.5rem 0.75rem",
        border: "1.5px solid #E5E7EB",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        outline: "none",
    },
    searchBtn: {
        padding: "0.5rem 1rem",
        background: "#0056D2",
        color: "#fff",
        border: "none",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        fontWeight: 600,
        cursor: "pointer",
    },
    resultsList: {
        display: "flex",
        flexDirection: "column" as const,
        gap: "0.5rem",
    },
    resultRow: {
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        padding: "0.625rem 0.75rem",
        background: "#FAFBFC",
        borderRadius: "0.5rem",
        border: "1px solid #E5E7EB",
    },
    inviteBtn: {
        padding: "0.375rem 0.75rem",
        background: "#2D8A4E",
        color: "#fff",
        border: "none",
        borderRadius: "0.375rem",
        fontSize: "0.8125rem",
        fontWeight: 600,
        cursor: "pointer",
    },
    errorMsg: {
        padding: "0.5rem 0.75rem",
        background: "#FEF2F2",
        color: "#D93025",
        borderRadius: "0.5rem",
        fontSize: "0.8125rem",
        marginBottom: "0.75rem",
    },
    successMsg: {
        padding: "0.5rem 0.75rem",
        background: "#ECFDF5",
        color: "#2D8A4E",
        borderRadius: "0.5rem",
        fontSize: "0.8125rem",
        marginBottom: "0.75rem",
    },
    empty: {
        display: "flex",
        flexDirection: "column" as const,
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        minHeight: "100vh",
        textAlign: "center" as const,
    },
    emptyTitle: {
        fontSize: "1.25rem",
        fontWeight: 700,
        color: "#1A1A2E",
        margin: "0.75rem 0 0.5rem",
    },
    emptyText: {
        fontSize: "0.875rem",
        color: "#6B7280",
    },
    loading: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        color: "#6B7280",
    },
};
