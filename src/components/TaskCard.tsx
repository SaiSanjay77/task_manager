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
}

interface Task {
    id: string;
    title: string;
    description?: string | null;
    status: string;
    visibility: string;
    dateAssigned: string;
    dateFinished?: string | null;
    creator: TaskUser;
    assignments: { user: TaskUser }[];
    subtasks: Subtask[];
}

interface TaskCardProps {
    task: Task;
    onClick: () => void;
}

const statusConfig: Record<
    string,
    { label: string; bg: string; color: string }
> = {
    TODO: { label: "To Do", bg: "#E8F0FE", color: "#0056D2" },
    IN_PROGRESS: {
        label: "In Progress",
        bg: "#FFFBEB",
        color: "#D4A017",
    },
    DONE: { label: "Done", bg: "#ECFDF5", color: "#2D8A4E" },
};

function formatDate(dateStr?: string | null): string {
    if (!dateStr) return "";
    try {
        return new Date(dateStr).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
        });
    } catch {
        return "";
    }
}

export default function TaskCard({ task, onClick }: TaskCardProps) {
    const statusCfg = statusConfig[task.status] || statusConfig.TODO;
    const doneSubtasks = task.subtasks.filter((s) => s.status === "DONE").length;
    const totalSubtasks = task.subtasks.length;
    const assignedDate = formatDate(task.dateAssigned);
    const finishedDate = formatDate(task.dateFinished);

    return (
        <div
            onClick={onClick}
            style={tcStyles.card}
            onMouseEnter={(e) => {
                (e.currentTarget as HTMLDivElement).style.boxShadow =
                    "0 4px 12px rgba(0,0,0,0.08), 0 2px 4px rgba(0,0,0,0.04)";
                (e.currentTarget as HTMLDivElement).style.transform =
                    "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.boxShadow =
                    "0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)";
                (e.currentTarget as HTMLDivElement).style.transform =
                    "translateY(0)";
            }}
        >
            {/* Top Row: Status Badge + Visibility */}
            <div style={tcStyles.topRow}>
                <span
                    style={{
                        ...tcStyles.statusBadge,
                        background: statusCfg.bg,
                        color: statusCfg.color,
                    }}
                >
                    {statusCfg.label}
                </span>
                {task.visibility === "PRIVATE" && (
                    <span title="Private">
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#6B7280"
                            strokeWidth="2"
                        >
                            <rect
                                x="3"
                                y="11"
                                width="18"
                                height="11"
                                rx="2"
                                ry="2"
                            />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                    </span>
                )}
            </div>

            {/* Title */}
            <h3 style={tcStyles.title}>{task.title}</h3>

            {/* Description preview */}
            {task.description && (
                <p style={tcStyles.desc}>
                    {task.description.length > 80
                        ? task.description.slice(0, 80) + "..."
                        : task.description}
                </p>
            )}

            {/* Date Row */}
            {(assignedDate || finishedDate) && (
                <div style={tcStyles.dateRow}>
                    {assignedDate && (
                        <span style={tcStyles.dateTag}>
                            <svg
                                width="11"
                                height="11"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#6B7280"
                                strokeWidth="2"
                                style={{ flexShrink: 0 }}
                            >
                                <rect
                                    x="3"
                                    y="4"
                                    width="18"
                                    height="18"
                                    rx="2"
                                    ry="2"
                                />
                                <line x1="16" y1="2" x2="16" y2="6" />
                                <line x1="8" y1="2" x2="8" y2="6" />
                                <line x1="3" y1="10" x2="21" y2="10" />
                            </svg>
                            {assignedDate}
                        </span>
                    )}
                    {finishedDate && (
                        <span style={tcStyles.finishTag}>
                            <svg
                                width="11"
                                height="11"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#2D8A4E"
                                strokeWidth="2"
                                style={{ flexShrink: 0 }}
                            >
                                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                <polyline points="22 4 12 14.01 9 11.01" />
                            </svg>
                            {finishedDate}
                        </span>
                    )}
                </div>
            )}

            {/* Bottom Row: Subtask count + Assignees */}
            <div style={tcStyles.bottomRow}>
                <div style={tcStyles.meta}>
                    {totalSubtasks > 0 && (
                        <span style={tcStyles.subtaskCount}>
                            <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#6B7280"
                                strokeWidth="2"
                            >
                                <path d="M9 11l3 3L22 4" />
                                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                            </svg>
                            {doneSubtasks}/{totalSubtasks}
                        </span>
                    )}
                </div>

                {/* Assignee Avatars */}
                <div style={tcStyles.avatarRow}>
                    {task.assignments.slice(0, 3).map((a, i) => (
                        <div
                            key={a.user.id}
                            style={{
                                ...tcStyles.avatar,
                                marginLeft: i > 0 ? -6 : 0,
                                zIndex: 3 - i,
                            }}
                            title={a.user.username}
                        >
                            {a.user.username.charAt(0).toUpperCase()}
                        </div>
                    ))}
                    {task.assignments.length > 3 && (
                        <div
                            style={{
                                ...tcStyles.avatar,
                                marginLeft: -6,
                                background: "#E5E7EB",
                                color: "#6B7280",
                            }}
                        >
                            +{task.assignments.length - 3}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

const tcStyles: Record<string, React.CSSProperties> = {
    card: {
        background: "#fff",
        borderRadius: "0.5rem",
        padding: "0.875rem",
        boxShadow:
            "0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)",
        cursor: "pointer",
        transition: "box-shadow 0.2s, transform 0.2s",
        border: "1px solid #F0F0F0",
    },
    topRow: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: "0.5rem",
    },
    statusBadge: {
        fontSize: "0.6875rem",
        fontWeight: 600,
        padding: "0.125rem 0.5rem",
        borderRadius: 10,
        textTransform: "uppercase" as const,
        letterSpacing: "0.02em",
    },
    title: {
        fontSize: "0.875rem",
        fontWeight: 600,
        color: "#1A1A2E",
        margin: "0 0 0.25rem 0",
        lineHeight: 1.4,
    },
    desc: {
        fontSize: "0.75rem",
        color: "#6B7280",
        margin: "0 0 0.5rem 0",
        lineHeight: 1.5,
    },
    dateRow: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        marginBottom: "0.5rem",
        flexWrap: "wrap" as const,
    },
    dateTag: {
        display: "inline-flex",
        alignItems: "center",
        gap: "0.25rem",
        fontSize: "0.6875rem",
        color: "#6B7280",
        background: "#F3F4F6",
        padding: "0.125rem 0.5rem",
        borderRadius: 10,
        fontWeight: 500,
    },
    finishTag: {
        display: "inline-flex",
        alignItems: "center",
        gap: "0.25rem",
        fontSize: "0.6875rem",
        color: "#2D8A4E",
        background: "#ECFDF5",
        padding: "0.125rem 0.5rem",
        borderRadius: 10,
        fontWeight: 500,
    },
    bottomRow: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
    },
    meta: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
    },
    subtaskCount: {
        display: "flex",
        alignItems: "center",
        gap: "0.25rem",
        fontSize: "0.75rem",
        color: "#6B7280",
    },
    avatarRow: {
        display: "flex",
        alignItems: "center",
    },
    avatar: {
        width: 22,
        height: 22,
        borderRadius: "50%",
        background: "#0056D2",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "0.625rem",
        fontWeight: 700,
        border: "2px solid #fff",
        position: "relative" as const,
    },
};
