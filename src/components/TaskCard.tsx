"use client";

import React from "react";
import { getRemainingTime } from "@/lib/permissions";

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
    deadline?: string | null;
    dateAssigned: string;
    dateFinished?: string | null;
    creator: TaskUser;
    assignedUserId?: string | null;
    assignedUser?: TaskUser | null;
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

export default function TaskCard({ task, onClick }: TaskCardProps) {
    const statusCfg = statusConfig[task.status] || statusConfig.TODO;
    const doneSubtasks = task.subtasks.filter(
        (s) => s.status === "DONE"
    ).length;
    const totalSubtasks = task.subtasks.length;

    // Deadline remaining time
    const deadlineText = task.deadline ? getRemainingTime(task.deadline) : null;
    const isOverdue = deadlineText?.startsWith("Overdue");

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
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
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
                    {/* Deadline badge */}
                    {deadlineText && task.status !== "DONE" && (
                        <span
                            style={{
                                ...tcStyles.deadlineBadge,
                                background: isOverdue ? "#FEF2F2" : "#FFFBEB",
                                color: isOverdue ? "#D93025" : "#D4A017",
                            }}
                            title={`Deadline: ${new Date(task.deadline!).toLocaleString()}`}
                        >
                            <svg
                                width="10"
                                height="10"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                style={{ flexShrink: 0 }}
                            >
                                <circle cx="12" cy="12" r="10" />
                                <polyline points="12 6 12 12 16 14" />
                            </svg>
                            {deadlineText}
                        </span>
                    )}
                </div>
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

            {/* Bottom Row: Subtask count + Assignee */}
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

                {/* Single Assignee Avatar */}
                <div style={tcStyles.avatarRow}>
                    {task.assignedUser && (
                        <div
                            style={tcStyles.avatar}
                            title={task.assignedUser.username}
                        >
                            {task.assignedUser.username
                                .charAt(0)
                                .toUpperCase()}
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
    deadlineBadge: {
        display: "inline-flex",
        alignItems: "center",
        gap: "0.2rem",
        fontSize: "0.625rem",
        fontWeight: 600,
        padding: "0.125rem 0.4rem",
        borderRadius: 10,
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
    bottomRow: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: "0.375rem",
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
