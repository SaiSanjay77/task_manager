"use client";

import React from "react";

interface TaskUser {
    id: string;
    username: string;
    email: string;
}

interface Subtask {
    id: string;
    title: string;
    status: string;
    assignedUserId?: string | null;
    assignedUser?: TaskUser | null;
}

interface SubtaskListProps {
    subtasks: Subtask[];
}

const statusConfig: Record<
    string,
    { label: string; bg: string; color: string }
> = {
    TODO: { label: "To Do", bg: "#E8F0FE", color: "#0056D2" },
    IN_PROGRESS: { label: "In Progress", bg: "#FFFBEB", color: "#D4A017" },
    DONE: { label: "Done", bg: "#ECFDF5", color: "#2D8A4E" },
};

export default function SubtaskList({ subtasks }: SubtaskListProps) {
    if (!subtasks || subtasks.length === 0) return null;

    return (
        <div style={stStyles.container}>
            <div style={stStyles.header}>
                <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#6B7280"
                    strokeWidth="2"
                >
                    <path d="M9 11l3 3L22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
                <span style={stStyles.headerText}>
                    Subtasks ({subtasks.length})
                </span>
                <span style={stStyles.ghostBadge} title="Ghost visibility: only admin and assigned user can see each subtask">
                    👻 Ghost
                </span>
            </div>
            <div style={stStyles.list}>
                {subtasks.map((st) => {
                    const cfg = statusConfig[st.status] || statusConfig.TODO;
                    return (
                        <div key={st.id} style={stStyles.item}>
                            <div
                                style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: "50%",
                                    background: cfg.color,
                                    flexShrink: 0,
                                    marginTop: 5,
                                }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <span style={stStyles.itemTitle}>
                                    {st.title}
                                </span>
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "0.5rem",
                                        marginTop: 2,
                                    }}
                                >
                                    <span
                                        style={{
                                            fontSize: "0.625rem",
                                            fontWeight: 600,
                                            color: cfg.color,
                                            background: cfg.bg,
                                            padding: "0 0.375rem",
                                            borderRadius: 8,
                                        }}
                                    >
                                        {cfg.label}
                                    </span>
                                    {st.assignedUser && (
                                        <span style={stStyles.assignee}>
                                            <svg
                                                width="10"
                                                height="10"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="#9CA3AF"
                                                strokeWidth="2"
                                            >
                                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                                <circle
                                                    cx="12"
                                                    cy="7"
                                                    r="4"
                                                />
                                            </svg>
                                            {st.assignedUser.username}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

const stStyles: Record<string, React.CSSProperties> = {
    container: {
        marginTop: "0.5rem",
    },
    header: {
        display: "flex",
        alignItems: "center",
        gap: "0.375rem",
        marginBottom: "0.5rem",
    },
    headerText: {
        fontSize: "0.8125rem",
        fontWeight: 600,
        color: "#1A1A2E",
        flex: 1,
    },
    ghostBadge: {
        fontSize: "0.625rem",
        fontWeight: 600,
        color: "#6B7280",
        background: "#F3F4F6",
        padding: "0.125rem 0.5rem",
        borderRadius: 10,
        cursor: "help",
    },
    list: {
        display: "flex",
        flexDirection: "column" as const,
        gap: "0.375rem",
    },
    item: {
        display: "flex",
        alignItems: "flex-start",
        gap: "0.5rem",
        padding: "0.375rem 0.5rem",
        background: "#F9FAFB",
        borderRadius: "0.375rem",
        border: "1px solid #F0F0F0",
    },
    itemTitle: {
        fontSize: "0.8125rem",
        color: "#1A1A2E",
        fontWeight: 500,
    },
    assignee: {
        display: "inline-flex",
        alignItems: "center",
        gap: "0.2rem",
        fontSize: "0.625rem",
        color: "#9CA3AF",
    },
};
