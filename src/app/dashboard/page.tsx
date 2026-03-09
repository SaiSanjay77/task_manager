"use client";

import React, { useState, useEffect, useCallback } from "react";
import TaskCard from "@/components/TaskCard";
import TaskModal from "@/components/TaskModal";
import { useWorkspace } from "@/components/WorkspaceContext";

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

const columns = [
    {
        key: "TODO",
        label: "To Do",
        color: "#0056D2",
        bg: "#E8F0FE",
        emptyIcon: "📋",
        emptyText: "No tasks yet",
    },
    {
        key: "IN_PROGRESS",
        label: "In Progress",
        color: "#D4A017",
        bg: "#FFFBEB",
        emptyIcon: "🔨",
        emptyText: "Nothing in progress",
    },
    {
        key: "DONE",
        label: "Done",
        color: "#2D8A4E",
        bg: "#ECFDF5",
        emptyIcon: "✅",
        emptyText: "No completed tasks",
    },
];

export default function DashboardPage() {
    const { activeWorkspaceId } = useWorkspace();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    const fetchTasks = useCallback(async () => {
        if (!activeWorkspaceId) return;
        setLoading(true);
        try {
            const res = await fetch(
                `/api/tasks?workspaceId=${activeWorkspaceId}`
            );
            if (res.ok) {
                const data = await res.json();
                setTasks(data);
            }
        } catch {
            // silently fail
        } finally {
            setLoading(false);
        }
    }, [activeWorkspaceId]);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    const handleTaskClick = (task: Task) => {
        setEditingTask(task);
        setModalOpen(true);
    };

    const handleNewTask = () => {
        setEditingTask(null);
        setModalOpen(true);
    };

    if (!activeWorkspaceId) {
        return (
            <div style={pgStyles.empty}>
                <div style={pgStyles.emptyCard}>
                    <span style={{ fontSize: "3rem" }}>🏢</span>
                    <h2 style={pgStyles.emptyTitle}>Select a Workspace</h2>
                    <p style={pgStyles.emptyText}>
                        Choose a workspace from the sidebar to get started, or
                        create a new one.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div style={pgStyles.page}>
            {/* Header */}
            <div style={pgStyles.header}>
                <div>
                    <h1 style={pgStyles.pageTitle}>Dashboard</h1>
                    <p style={pgStyles.pageSubtitle}>
                        {tasks.length} task{tasks.length !== 1 ? "s" : ""} total
                    </p>
                </div>
                <button
                    onClick={handleNewTask}
                    style={pgStyles.addBtn}
                    onMouseEnter={(e) =>
                        ((
                            e.currentTarget as HTMLButtonElement
                        ).style.background = "#003D99")
                    }
                    onMouseLeave={(e) =>
                        ((
                            e.currentTarget as HTMLButtonElement
                        ).style.background = "#0056D2")
                    }
                >
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#fff"
                        strokeWidth="2"
                    >
                        <path d="M12 5v14M5 12h14" />
                    </svg>
                    Add Task
                </button>
            </div>

            {/* Loading */}
            {loading && (
                <div style={pgStyles.loadingRow}>
                    <div style={pgStyles.spinner} />
                    <span>Loading tasks...</span>
                </div>
            )}

            {/* Kanban Columns */}
            {!loading && (
                <div style={pgStyles.kanban}>
                    {columns.map((col) => {
                        const colTasks = tasks.filter(
                            (t) => t.status === col.key
                        );
                        return (
                            <div key={col.key} style={pgStyles.column}>
                                {/* Column Header */}
                                <div style={pgStyles.colHeader}>
                                    <div
                                        style={{
                                            ...pgStyles.colDot,
                                            background: col.color,
                                        }}
                                    />
                                    <span style={pgStyles.colTitle}>
                                        {col.label}
                                    </span>
                                    <span
                                        style={{
                                            ...pgStyles.colCount,
                                            background: col.bg,
                                            color: col.color,
                                        }}
                                    >
                                        {colTasks.length}
                                    </span>
                                </div>

                                {/* Tasks */}
                                <div style={pgStyles.colBody}>
                                    {colTasks.length === 0 ? (
                                        <div style={pgStyles.colEmpty}>
                                            <span style={{ fontSize: "2rem" }}>
                                                {col.emptyIcon}
                                            </span>
                                            <span
                                                style={pgStyles.colEmptyText}
                                            >
                                                {col.emptyText}
                                            </span>
                                        </div>
                                    ) : (
                                        colTasks.map((task) => (
                                            <TaskCard
                                                key={task.id}
                                                task={task}
                                                onClick={() =>
                                                    handleTaskClick(task)
                                                }
                                            />
                                        ))
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Task Modal */}
            {modalOpen && activeWorkspaceId && (
                <TaskModal
                    workspaceId={activeWorkspaceId}
                    task={editingTask}
                    onClose={() => {
                        setModalOpen(false);
                        setEditingTask(null);
                    }}
                    onSaved={fetchTasks}
                />
            )}
        </div>
    );
}

const pgStyles: Record<string, React.CSSProperties> = {
    page: {
        padding: "1.5rem 2rem",
        minHeight: "100vh",
    },
    header: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: "1.5rem",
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
        marginTop: "0.125rem",
    },
    addBtn: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        padding: "0.625rem 1.25rem",
        background: "#0056D2",
        color: "#fff",
        border: "none",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        fontWeight: 600,
        cursor: "pointer",
        transition: "background 0.15s",
    },
    loadingRow: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.75rem",
        padding: "3rem",
        color: "#6B7280",
        fontSize: "0.9375rem",
    },
    spinner: {
        width: 20,
        height: 20,
        border: "2px solid #E5E7EB",
        borderTopColor: "#0056D2",
        borderRadius: "50%",
        animation: "spin 0.6s linear infinite",
    },
    kanban: {
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: "1rem",
        alignItems: "flex-start",
    },
    column: {
        background: "#F5F7F8",
        borderRadius: "0.75rem",
        padding: "1rem",
        minHeight: 300,
    },
    colHeader: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        marginBottom: "0.75rem",
        paddingBottom: "0.75rem",
        borderBottom: "1px solid #E5E7EB",
    },
    colDot: {
        width: 8,
        height: 8,
        borderRadius: "50%",
    },
    colTitle: {
        fontSize: "0.875rem",
        fontWeight: 700,
        color: "#1A1A2E",
        flex: 1,
    },
    colCount: {
        fontSize: "0.75rem",
        fontWeight: 700,
        padding: "0.125rem 0.5rem",
        borderRadius: 10,
    },
    colBody: {
        display: "flex",
        flexDirection: "column" as const,
        gap: "0.5rem",
    },
    colEmpty: {
        display: "flex",
        flexDirection: "column" as const,
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1rem",
        gap: "0.5rem",
    },
    colEmptyText: {
        fontSize: "0.8125rem",
        color: "#9CA3AF",
    },
    empty: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        minHeight: "100vh",
    },
    emptyCard: {
        textAlign: "center" as const,
        padding: "3rem",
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
        maxWidth: 280,
    },
};
