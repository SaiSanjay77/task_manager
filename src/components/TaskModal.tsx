"use client";

import React, { useState, useEffect } from "react";
import AssignmentSearch from "./AssignmentSearch";

interface TaskUser {
    id: string;
    username: string;
    email: string;
}

interface SubtaskData {
    id?: string;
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
    subtasks: SubtaskData[];
}

interface TaskModalProps {
    workspaceId: string;
    task?: Task | null; // null = create mode
    onClose: () => void;
    onSaved: () => void;
}

interface InlineSubtask {
    tempId: string;
    title: string;
    assignedUserId?: string;
    assignedUser?: TaskUser | null;
}

function formatDateForInput(dateStr?: string | null): string {
    if (!dateStr) return "";
    try {
        return new Date(dateStr).toISOString().slice(0, 10);
    } catch {
        return "";
    }
}

function formatDateTimeForInput(dateStr?: string | null): string {
    if (!dateStr) return "";
    try {
        const d = new Date(dateStr);
        const pad = (n: number) => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
        return "";
    }
}

export default function TaskModal({
    workspaceId,
    task,
    onClose,
    onSaved,
}: TaskModalProps) {
    const isEdit = !!task;
    const [title, setTitle] = useState(task?.title || "");
    const [description, setDescription] = useState(task?.description || "");
    const [status, setStatus] = useState(task?.status || "TODO");
    const [visibility, setVisibility] = useState(task?.visibility || "PUBLIC");
    const [deadline, setDeadline] = useState(
        formatDateTimeForInput(task?.deadline)
    );
    const [assignee, setAssignee] = useState<TaskUser | null>(
        task?.assignedUser || null
    );
    const [inlineSubtasks, setInlineSubtasks] = useState<InlineSubtask[]>(
        task?.subtasks?.map((st, i) => ({
            tempId: st.id || `existing-${i}`,
            title: st.title,
            assignedUserId: st.assignedUserId || undefined,
            assignedUser: st.assignedUser || null,
        })) || []
    );
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "";
        };
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) {
            setError("Title is required");
            return;
        }

        setSaving(true);
        setError("");

        try {
            const payload: Record<string, unknown> = {
                title: title.trim(),
                description: description.trim() || null,
                status,
                visibility,
                workspaceId,
                assignedUserId: assignee?.id || null,
                deadline: deadline ? new Date(deadline).toISOString() : null,
                subtasks: inlineSubtasks
                    .filter((st) => st.title.trim())
                    .map((st) => ({
                        title: st.title.trim(),
                        assignedUserId: st.assignedUserId || null,
                    })),
            };

            const url = isEdit ? `/api/tasks/${task.id}` : "/api/tasks";
            const method = isEdit ? "PATCH" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.error || "Failed to save task");
                return;
            }

            onSaved();
            onClose();
        } catch {
            setError("Something went wrong");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!task) return;
        if (!confirm("Delete this task? It will be soft-deleted.")) return;

        await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
        onSaved();
        onClose();
    };

    const addSubtaskRow = () => {
        setInlineSubtasks((prev) => [
            ...prev,
            {
                tempId: `new-${Date.now()}-${Math.random()}`,
                title: "",
                assignedUser: null,
            },
        ]);
    };

    const removeSubtaskRow = (tempId: string) => {
        setInlineSubtasks((prev) => prev.filter((st) => st.tempId !== tempId));
    };

    const updateSubtaskTitle = (tempId: string, newTitle: string) => {
        setInlineSubtasks((prev) =>
            prev.map((st) =>
                st.tempId === tempId ? { ...st, title: newTitle } : st
            )
        );
    };

    const updateSubtaskAssignee = (tempId: string, users: TaskUser[]) => {
        const user = users[0] || null;
        setInlineSubtasks((prev) =>
            prev.map((st) =>
                st.tempId === tempId
                    ? {
                          ...st,
                          assignedUserId: user?.id,
                          assignedUser: user,
                      }
                    : st
            )
        );
    };

    const statusOptions = [
        {
            value: "TODO",
            label: "To Do",
            icon: "📋",
            color: "#0056D2",
        },
        {
            value: "IN_PROGRESS",
            label: "In Progress",
            icon: "🔨",
            color: "#D4A017",
        },
        {
            value: "DONE",
            label: "Done",
            icon: "✅",
            color: "#2D8A4E",
        },
    ];

    const visibilityOptions = [
        { value: "PUBLIC", label: "Public", icon: "🌐" },
        { value: "PRIVATE", label: "Private", icon: "🔒" },
    ];

    return (
        <div
            className="modal-backdrop"
            style={mStyles.backdrop}
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="modal-content" style={mStyles.modal}>
                {/* Header */}
                <div style={mStyles.header}>
                    <h2 style={mStyles.headerTitle}>
                        {isEdit ? "Edit Task" : "New Task"}
                    </h2>
                    <div style={mStyles.headerActions}>
                        {isEdit && (
                            <button
                                onClick={handleDelete}
                                style={mStyles.deleteBtn}
                                type="button"
                            >
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#D93025"
                                    strokeWidth="2"
                                >
                                    <polyline points="3 6 5 6 21 6" />
                                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5-3h4a1 1 0 0 1 1 1v1H9V4a1 1 0 0 1 1-1z" />
                                </svg>
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            style={mStyles.closeBtn}
                            type="button"
                        >
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#6B7280"
                                strokeWidth="2"
                            >
                                <path d="M18 6L6 18M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Error */}
                {error && <div style={mStyles.error}>{error}</div>}

                {/* Form */}
                <form onSubmit={handleSubmit} style={mStyles.form}>
                    {/* Title */}
                    <div style={mStyles.field}>
                        <label style={mStyles.label}>Title</label>
                        <input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Task title"
                            style={mStyles.input}
                            autoFocus
                        />
                    </div>

                    {/* Description */}
                    <div style={mStyles.field}>
                        <label style={mStyles.label}>Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Add a description..."
                            style={mStyles.textarea}
                            rows={3}
                        />
                    </div>

                    {/* Status & Visibility Row */}
                    <div style={mStyles.row}>
                        <div style={{ ...mStyles.field, flex: 1 }}>
                            <label style={mStyles.label}>Status</label>
                            <div style={mStyles.selectWrapper}>
                                <select
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                    style={{
                                        ...mStyles.select,
                                        color:
                                            statusOptions.find(
                                                (s) => s.value === status
                                            )?.color || "#1A1A2E",
                                    }}
                                >
                                    {statusOptions.map((opt) => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.icon} {opt.label}
                                        </option>
                                    ))}
                                </select>
                                <span style={mStyles.selectChevron}>
                                    <svg
                                        width="14"
                                        height="14"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#6B7280"
                                        strokeWidth="2"
                                    >
                                        <path d="M6 9l6 6 6-6" />
                                    </svg>
                                </span>
                            </div>
                        </div>
                        <div style={{ ...mStyles.field, flex: 1 }}>
                            <label style={mStyles.label}>Visibility</label>
                            <div style={mStyles.selectWrapper}>
                                <select
                                    value={visibility}
                                    onChange={(e) =>
                                        setVisibility(e.target.value)
                                    }
                                    style={mStyles.select}
                                >
                                    {visibilityOptions.map((opt) => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.icon} {opt.label}
                                        </option>
                                    ))}
                                </select>
                                <span style={mStyles.selectChevron}>
                                    <svg
                                        width="14"
                                        height="14"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#6B7280"
                                        strokeWidth="2"
                                    >
                                        <path d="M6 9l6 6 6-6" />
                                    </svg>
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Deadline */}
                    <div style={mStyles.field}>
                        <label style={mStyles.label}>
                            <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#D4A017"
                                strokeWidth="2"
                                style={{
                                    verticalAlign: "text-bottom",
                                    marginRight: 4,
                                }}
                            >
                                <circle cx="12" cy="12" r="10" />
                                <polyline points="12 6 12 12 16 14" />
                            </svg>
                            Deadline
                        </label>
                        <input
                            type="datetime-local"
                            value={deadline}
                            onChange={(e) => setDeadline(e.target.value)}
                            style={mStyles.dateInput}
                        />
                    </div>

                    {/* Assignee (single) */}
                    <div style={mStyles.field}>
                        <label style={mStyles.label}>Assign To</label>
                        <AssignmentSearch
                            workspaceId={workspaceId}
                            selectedUsers={assignee ? [assignee] : []}
                            onChange={(users: TaskUser[]) =>
                                setAssignee(users[0] || null)
                            }
                        />
                    </div>

                    {/* Inline Subtask Creation */}
                    <div style={mStyles.field}>
                        <label style={mStyles.label}>
                            <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#6B7280"
                                strokeWidth="2"
                                style={{
                                    verticalAlign: "text-bottom",
                                    marginRight: 4,
                                }}
                            >
                                <path d="M9 11l3 3L22 4" />
                                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                            </svg>
                            Subtasks
                            <span
                                style={{
                                    fontSize: "0.6875rem",
                                    color: "#9CA3AF",
                                    marginLeft: 6,
                                    fontWeight: 400,
                                }}
                            >
                                ghost visibility — only admin & assigned user
                                can see each subtask
                            </span>
                        </label>

                        {/* Subtask rows */}
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "0.5rem",
                            }}
                        >
                            {inlineSubtasks.map((st) => (
                                <div
                                    key={st.tempId}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "0.5rem",
                                        background: "#F9FAFB",
                                        border: "1px solid #E5E7EB",
                                        borderRadius: "0.5rem",
                                        padding: "0.5rem",
                                    }}
                                >
                                    <svg
                                        width="14"
                                        height="14"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#9CA3AF"
                                        strokeWidth="2"
                                        style={{ flexShrink: 0 }}
                                    >
                                        <path d="M9 11l3 3L22 4" />
                                    </svg>
                                    <input
                                        value={st.title}
                                        onChange={(e) =>
                                            updateSubtaskTitle(
                                                st.tempId,
                                                e.target.value
                                            )
                                        }
                                        placeholder="Subtask title"
                                        style={{
                                            ...mStyles.input,
                                            flex: 1,
                                            padding: "0.375rem 0.5rem",
                                            fontSize: "0.8125rem",
                                            border: "1px solid #E5E7EB",
                                        }}
                                    />
                                    <div style={{ flex: "0 0 160px" }}>
                                        <AssignmentSearch
                                            workspaceId={workspaceId}
                                            selectedUsers={
                                                st.assignedUser
                                                    ? [st.assignedUser]
                                                    : []
                                            }
                                            onChange={(users: TaskUser[]) =>
                                                updateSubtaskAssignee(
                                                    st.tempId,
                                                    users
                                                )
                                            }
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            removeSubtaskRow(st.tempId)
                                        }
                                        style={{
                                            background: "none",
                                            border: "none",
                                            cursor: "pointer",
                                            padding: 2,
                                            display: "flex",
                                            flexShrink: 0,
                                        }}
                                    >
                                        <svg
                                            width="14"
                                            height="14"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="#D93025"
                                            strokeWidth="2"
                                        >
                                            <path d="M18 6L6 18M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            ))}

                            <button
                                type="button"
                                onClick={addSubtaskRow}
                                style={mStyles.addSubtaskBtn}
                            >
                                <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <path d="M12 5v14M5 12h14" />
                                </svg>
                                Add Subtask
                            </button>
                        </div>
                    </div>

                    {/* Actions */}
                    <div style={mStyles.actions}>
                        <button
                            type="button"
                            onClick={onClose}
                            style={mStyles.cancelBtn}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            style={{
                                ...mStyles.saveBtn,
                                opacity: saving ? 0.7 : 1,
                            }}
                        >
                            {saving
                                ? "Saving..."
                                : isEdit
                                  ? "Update Task"
                                  : "Create Task"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

const mStyles: Record<string, React.CSSProperties> = {
    backdrop: {
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: "1rem",
    },
    modal: {
        width: "100%",
        maxWidth: 620,
        maxHeight: "90vh",
        background: "#fff",
        borderRadius: "0.75rem",
        boxShadow:
            "0 20px 60px rgba(0,0,0,0.15), 0 4px 16px rgba(0,0,0,0.08)",
        overflow: "auto",
    },
    header: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "1.25rem 1.5rem",
        borderBottom: "1px solid #E5E7EB",
    },
    headerTitle: {
        fontSize: "1.125rem",
        fontWeight: 700,
        color: "#1A1A2E",
        margin: 0,
    },
    headerActions: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
    },
    deleteBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 4,
        borderRadius: 4,
        display: "flex",
    },
    closeBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 4,
        borderRadius: 4,
        display: "flex",
    },
    error: {
        padding: "0.625rem 1.5rem",
        background: "#FEF2F2",
        color: "#D93025",
        fontSize: "0.8125rem",
        borderBottom: "1px solid #FECACA",
    },
    form: {
        padding: "1.25rem 1.5rem",
        display: "flex",
        flexDirection: "column" as const,
        gap: "1rem",
    },
    field: {
        display: "flex",
        flexDirection: "column" as const,
        gap: "0.375rem",
    },
    label: {
        fontSize: "0.8125rem",
        fontWeight: 600,
        color: "#1A1A2E",
        display: "flex",
        alignItems: "center",
    },
    input: {
        padding: "0.5rem 0.75rem",
        border: "1.5px solid #E5E7EB",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        outline: "none",
        background: "#FAFAFA",
        transition: "border-color 0.15s, box-shadow 0.15s",
    },
    textarea: {
        padding: "0.5rem 0.75rem",
        border: "1.5px solid #E5E7EB",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        outline: "none",
        background: "#FAFAFA",
        resize: "vertical" as const,
        fontFamily: "inherit",
        transition: "border-color 0.15s, box-shadow 0.15s",
    },
    row: {
        display: "flex",
        gap: "1rem",
    },
    selectWrapper: {
        position: "relative" as const,
    },
    select: {
        width: "100%",
        padding: "0.5rem 2rem 0.5rem 0.75rem",
        border: "1.5px solid #E5E7EB",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        outline: "none",
        background: "#FAFAFA",
        cursor: "pointer",
        appearance: "none" as const,
        transition: "border-color 0.15s, box-shadow 0.15s",
        fontWeight: 500,
    },
    selectChevron: {
        position: "absolute" as const,
        right: 8,
        top: "50%",
        transform: "translateY(-50%)",
        pointerEvents: "none" as const,
        display: "flex",
        alignItems: "center",
    },
    dateInput: {
        padding: "0.5rem 0.75rem",
        border: "1.5px solid #E5E7EB",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        outline: "none",
        background: "#FAFAFA",
        cursor: "pointer",
        fontFamily: "inherit",
        color: "#1A1A2E",
        transition: "border-color 0.15s, box-shadow 0.15s",
    },
    addSubtaskBtn: {
        display: "flex",
        alignItems: "center",
        gap: "0.375rem",
        padding: "0.5rem 0.75rem",
        background: "transparent",
        border: "1.5px dashed #D1D5DB",
        borderRadius: "0.5rem",
        fontSize: "0.8125rem",
        color: "#6B7280",
        cursor: "pointer",
        fontWeight: 500,
        transition: "all 0.15s",
    },
    actions: {
        display: "flex",
        justifyContent: "flex-end",
        gap: "0.5rem",
        marginTop: "0.5rem",
    },
    cancelBtn: {
        padding: "0.5rem 1rem",
        background: "transparent",
        border: "1px solid #E5E7EB",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        color: "#6B7280",
        cursor: "pointer",
        fontWeight: 500,
        transition: "all 0.15s",
    },
    saveBtn: {
        padding: "0.5rem 1.25rem",
        background: "#0056D2",
        color: "#fff",
        border: "none",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        fontWeight: 600,
        cursor: "pointer",
        transition: "all 0.15s",
    },
};
