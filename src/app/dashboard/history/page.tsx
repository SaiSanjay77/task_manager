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

export default function HistoryPage() {
    const { activeWorkspaceId } = useWorkspace();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    const fetchHistory = useCallback(async () => {
        if (!activeWorkspaceId) return;
        setLoading(true);
        try {
            let url = `/api/tasks?workspaceId=${activeWorkspaceId}&status=DONE`;
            if (dateFrom) url += `&dateFrom=${dateFrom}`;
            if (dateTo) url += `&dateTo=${dateTo}`;
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                setTasks(data);
            }
        } catch {
            // silently fail
        } finally {
            setLoading(false);
        }
    }, [activeWorkspaceId, dateFrom, dateTo]);

    useEffect(() => {
        fetchHistory();
    }, [fetchHistory]);

    const handleTaskClick = (task: Task) => {
        setEditingTask(task);
        setModalOpen(true);
    };

    if (!activeWorkspaceId) {
        return (
            <div style={hStyles.empty}>
                <div style={hStyles.emptyCard}>
                    <span style={{ fontSize: "3rem" }}>🏢</span>
                    <h2 style={hStyles.emptyTitle}>Select a Workspace</h2>
                    <p style={hStyles.emptyText}>
                        Choose a workspace from the sidebar to view task
                        history.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div style={hStyles.page}>
            {/* Header */}
            <div style={hStyles.header}>
                <div>
                    <h1 style={hStyles.pageTitle}>Task History</h1>
                    <p style={hStyles.pageSubtitle}>
                        {tasks.length} completed task
                        {tasks.length !== 1 ? "s" : ""}
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div style={hStyles.filters}>
                <div style={hStyles.filterGroup}>
                    <label style={hStyles.filterLabel}>From</label>
                    <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        style={hStyles.dateInput}
                    />
                </div>
                <div style={hStyles.filterGroup}>
                    <label style={hStyles.filterLabel}>To</label>
                    <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        style={hStyles.dateInput}
                    />
                </div>
                {(dateFrom || dateTo) && (
                    <button
                        onClick={() => {
                            setDateFrom("");
                            setDateTo("");
                        }}
                        style={hStyles.clearBtn}
                    >
                        Clear Filters
                    </button>
                )}
            </div>

            {/* Loading */}
            {loading && (
                <div style={hStyles.loadingRow}>
                    <div style={hStyles.spinner} />
                    <span>Loading history...</span>
                </div>
            )}

            {/* Completed Tasks List */}
            {!loading && tasks.length === 0 && (
                <div style={hStyles.emptyState}>
                    <span style={{ fontSize: "2.5rem" }}>🎉</span>
                    <p style={hStyles.emptyStateText}>
                        No completed tasks yet. They&apos;ll appear here when
                        tasks are marked as Done.
                    </p>
                </div>
            )}

            {!loading && tasks.length > 0 && (
                <div style={hStyles.taskGrid}>
                    {tasks.map((task) => (
                        <TaskCard
                            key={task.id}
                            task={task}
                            onClick={() => handleTaskClick(task)}
                        />
                    ))}
                </div>
            )}

            {/* Task Modal */}
            {modalOpen && activeWorkspaceId && editingTask && (
                <TaskModal
                    workspaceId={activeWorkspaceId}
                    task={editingTask}
                    onClose={() => {
                        setModalOpen(false);
                        setEditingTask(null);
                    }}
                    onSaved={fetchHistory}
                />
            )}
        </div>
    );
}

const hStyles: Record<string, React.CSSProperties> = {
    page: {
        padding: "1.5rem 2rem",
        minHeight: "100vh",
    },
    header: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: "1rem",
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
    filters: {
        display: "flex",
        alignItems: "flex-end",
        gap: "1rem",
        marginBottom: "1.5rem",
        padding: "1rem",
        background: "#F5F7F8",
        borderRadius: "0.75rem",
        border: "1px solid #E5E7EB",
    },
    filterGroup: {
        display: "flex",
        flexDirection: "column" as const,
        gap: "0.25rem",
    },
    filterLabel: {
        fontSize: "0.75rem",
        fontWeight: 600,
        color: "#6B7280",
        textTransform: "uppercase" as const,
        letterSpacing: "0.05em",
    },
    dateInput: {
        padding: "0.5rem 0.75rem",
        border: "1.5px solid #E5E7EB",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        outline: "none",
        background: "#fff",
        cursor: "pointer",
        fontFamily: "inherit",
        color: "#1A1A2E",
    },
    clearBtn: {
        padding: "0.5rem 1rem",
        background: "transparent",
        border: "1px solid #E5E7EB",
        borderRadius: "0.5rem",
        fontSize: "0.8125rem",
        color: "#6B7280",
        cursor: "pointer",
        fontWeight: 500,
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
        borderTopColor: "#2D8A4E",
        borderRadius: "50%",
        animation: "spin 0.6s linear infinite",
    },
    taskGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
        gap: "0.75rem",
    },
    emptyState: {
        display: "flex",
        flexDirection: "column" as const,
        alignItems: "center",
        justifyContent: "center",
        padding: "4rem 2rem",
        gap: "0.75rem",
    },
    emptyStateText: {
        fontSize: "0.9375rem",
        color: "#9CA3AF",
        textAlign: "center" as const,
        maxWidth: 300,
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
