"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";

interface Invitation {
    id: string;
    workspaceId: string;
    status: string;
    createdAt: string;
    workspace: { id: string; name: string };
    inviter: { id: string; username: string; email: string };
}

export default function InboxPopover() {
    const [open, setOpen] = useState(false);
    const [invitations, setInvitations] = useState<Invitation[]>([]);
    const [loading, setLoading] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const fetchInvitations = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/invitations");
            if (res.ok) {
                const data = await res.json();
                setInvitations(data);
            }
        } catch {
            // silently fail
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchInvitations();
        
        // Optional polling every 30s
        const interval = setInterval(fetchInvitations, 30000);
        return () => clearInterval(interval);
    }, [fetchInvitations]);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(e.target as Node)
            ) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const handleAction = async (invitationId: string, action: "accept" | "decline") => {
        const res = await fetch(`/api/invitations/${invitationId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action }),
        });

        if (res.ok) {
            fetchInvitations();
            // If we're accepting and no active workspace, the layout will refresh it,
            // but we can trigger a hard reload or just let the user see it in sidebar
            if (action === "accept") {
                window.location.reload(); // Quick way to refresh workspaces list
            }
        }
    };

    const handleMarkAllRead = async () => {
        // Technically this declines all pending or we could just clear them from view.
        // For now, let's just decline all to clear the inbox.
        for (const inv of invitations) {
            await handleAction(inv.id, "decline");
        }
    };

    return (
        <div ref={containerRef} style={popoverStyles.container}>
            {/* Bell Icon */}
            <button
                onClick={() => setOpen(!open)}
                style={popoverStyles.bellBtn}
                title="Notifications"
            >
                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#1A1A2E"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
                    <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
                </svg>
                {invitations.length > 0 && (
                    <span style={popoverStyles.badge}>
                        {invitations.length}
                    </span>
                )}
            </button>

            {/* Dropdown Panel */}
            {open && (
                <div style={popoverStyles.dropdown}>
                    <div style={popoverStyles.header}>
                        <h4 style={popoverStyles.title}>Inbox</h4>
                        {invitations.length > 0 && (
                            <button
                                onClick={handleMarkAllRead}
                                style={popoverStyles.clearBtn}
                            >
                                Clear all
                            </button>
                        )}
                    </div>
                    
                    <div style={popoverStyles.list}>
                        {loading && invitations.length === 0 ? (
                            <div style={popoverStyles.empty}>Loading...</div>
                        ) : invitations.length === 0 ? (
                            <div style={popoverStyles.empty}>
                                <svg
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#9CA3AF"
                                    strokeWidth="1.5"
                                    style={{ marginBottom: "0.5rem" }}
                                >
                                    <path d="M22 12h-6l-2 3H10l-2-3H2" />
                                    <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
                                </svg>
                                <span>No new notifications</span>
                            </div>
                        ) : (
                            invitations.map((inv) => (
                                <div key={inv.id} style={popoverStyles.item}>
                                    <div style={popoverStyles.itemInfo}>
                                        <div style={popoverStyles.message}>
                                            <span style={{ fontWeight: 600, color: "#1A1A2E" }}>
                                                {inv.inviter.username}
                                            </span>{" "}
                                            invited you to join{" "}
                                            <span style={{ fontWeight: 600, color: "#1A1A2E" }}>
                                                {inv.workspace.name}
                                            </span>
                                        </div>
                                        <div style={popoverStyles.time}>
                                            {new Date(inv.createdAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                    <div style={popoverStyles.actions}>
                                        <button
                                            onClick={() => handleAction(inv.id, "accept")}
                                            style={popoverStyles.acceptBtn}
                                        >
                                            Accept
                                        </button>
                                        <button
                                            onClick={() => handleAction(inv.id, "decline")}
                                            style={popoverStyles.declineBtn}
                                        >
                                            Decline
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

const popoverStyles: Record<string, React.CSSProperties> = {
    container: {
        position: "relative",
        display: "flex",
        alignItems: "center",
    },
    bellBtn: {
        background: "transparent",
        border: "none",
        cursor: "pointer",
        padding: "0.5rem",
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        transition: "background 0.15s",
    },
    badge: {
        position: "absolute",
        top: 2,
        right: 4,
        background: "#D93025",
        color: "white",
        fontSize: "0.625rem",
        fontWeight: 700,
        height: 16,
        minWidth: 16,
        padding: "0 4px",
        borderRadius: 8,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 0 0 2px white",
    },
    dropdown: {
        position: "absolute",
        top: "calc(100% + 0.5rem)",
        right: 0,
        width: 340,
        background: "rgba(255, 255, 255, 0.95)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(229, 231, 235, 0.5)",
        borderRadius: "0.75rem",
        boxShadow: "0 10px 40px -10px rgba(0,0,0,0.1), 0 1px 3px rgba(0,0,0,0.05)",
        zIndex: 100,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
    },
    header: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "1rem 1.25rem",
        borderBottom: "1px solid rgba(229, 231, 235, 0.5)",
        background: "rgba(249, 250, 251, 0.5)",
    },
    title: {
        margin: 0,
        fontSize: "0.9375rem",
        fontWeight: 600,
        color: "#1A1A2E",
    },
    clearBtn: {
        background: "transparent",
        border: "none",
        color: "#6B7280",
        fontSize: "0.75rem",
        cursor: "pointer",
        padding: 0,
        fontWeight: 500,
    },
    list: {
        maxHeight: 360,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
    },
    empty: {
        padding: "3rem 1.5rem",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: "#9CA3AF",
        fontSize: "0.875rem",
    },
    item: {
        display: "flex",
        flexDirection: "column",
        padding: "1rem 1.25rem",
        borderBottom: "1px solid rgba(229, 231, 235, 0.5)",
        gap: "0.75rem",
        transition: "background 0.15s",
    },
    itemInfo: {
        display: "flex",
        flexDirection: "column",
        gap: "0.25rem",
    },
    message: {
        fontSize: "0.875rem",
        color: "#4B5563",
        lineHeight: 1.4,
    },
    time: {
        fontSize: "0.75rem",
        color: "#9CA3AF",
    },
    actions: {
        display: "flex",
        gap: "0.5rem",
    },
    acceptBtn: {
        flex: 1,
        background: "#0056D2",
        color: "white",
        border: "none",
        padding: "0.375rem 0",
        borderRadius: "0.375rem",
        fontSize: "0.8125rem",
        fontWeight: 600,
        cursor: "pointer",
    },
    declineBtn: {
        flex: 1,
        background: "#F3F4F6",
        color: "#4B5563",
        border: "1px solid #E5E7EB",
        padding: "0.375rem 0",
        borderRadius: "0.375rem",
        fontSize: "0.8125rem",
        fontWeight: 600,
        cursor: "pointer",
    },
};
