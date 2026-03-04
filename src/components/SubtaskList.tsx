"use client";

import React, { useState } from "react";

interface Subtask {
    id: string;
    title: string;
    status: string;
    subtasks?: Subtask[];
}

interface SubtaskListProps {
    subtasks: Subtask[];
    workspaceId: string;
    parentId: string;
    onRefresh: () => void;
}

export default function SubtaskList({
    subtasks,
    workspaceId,
    parentId,
    onRefresh,
}: SubtaskListProps) {
    const [expanded, setExpanded] = useState(true);
    const [newTitle, setNewTitle] = useState("");
    const [adding, setAdding] = useState(false);

    const handleAdd = async (e: React.SyntheticEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        await fetch("/api/tasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title: newTitle.trim(),
                workspaceId,
                parentId,
            }),
        });

        setNewTitle("");
        setAdding(false);
        onRefresh();
    };

    const toggleStatus = async (subtask: Subtask) => {
        const newStatus = subtask.status === "DONE" ? "TODO" : "DONE";
        await fetch(`/api/tasks/${subtask.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: newStatus }),
        });
        onRefresh();
    };

    const doneCount = subtasks.filter((s) => s.status === "DONE").length;

    return (
        <div style={slStyles.container}>
            {/* Header */}
            <div style={slStyles.header}>
                <button
                    onClick={() => setExpanded(!expanded)}
                    style={slStyles.toggleBtn}
                    type="button"
                >
                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#6B7280"
                        strokeWidth="2"
                        style={{
                            transform: expanded
                                ? "rotate(90deg)"
                                : "rotate(0deg)",
                            transition: "transform 0.2s",
                        }}
                    >
                        <path d="M9 18l6-6-6-6" />
                    </svg>
                    <span style={slStyles.headerText}>
                        Subtasks ({doneCount}/{subtasks.length})
                    </span>
                </button>
                <button
                    onClick={() => setAdding(!adding)}
                    style={slStyles.addBtn}
                    type="button"
                >
                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#0056D2"
                        strokeWidth="2"
                    >
                        <path d="M12 5v14M5 12h14" />
                    </svg>
                </button>
            </div>

            {/* Progress bar */}
            {subtasks.length > 0 && (
                <div style={slStyles.progressBar}>
                    <div
                        style={{
                            ...slStyles.progressFill,
                            width: `${(doneCount / subtasks.length) * 100}%`,
                        }}
                    />
                </div>
            )}

            {/* Add subtask form */}
            {adding && (
                <div style={slStyles.addForm}>
                    <input
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Subtask title"
                        style={slStyles.addInput}
                        autoFocus
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                handleAdd(e);
                            }
                        }}
                    />
                    <button type="button" onClick={handleAdd} style={slStyles.addSubmit}>
                        Add
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setAdding(false);
                            setNewTitle("");
                        }}
                        style={slStyles.addCancel}
                    >
                        Cancel
                    </button>
                </div>
            )}

            {/* Subtask items */}
            {expanded && (
                <div
                    className={expanded ? "subtask-enter" : "subtask-exit"}
                    style={slStyles.list}
                >
                    {subtasks.map((subtask) => (
                        <div key={subtask.id} style={slStyles.item}>
                            <button
                                onClick={() => toggleStatus(subtask)}
                                style={{
                                    ...slStyles.checkbox,
                                    background:
                                        subtask.status === "DONE"
                                            ? "#2D8A4E"
                                            : "transparent",
                                    border:
                                        subtask.status === "DONE"
                                            ? "2px solid #2D8A4E"
                                            : "2px solid #D1D5DB",
                                }}
                                type="button"
                            >
                                {subtask.status === "DONE" && (
                                    <svg
                                        width="10"
                                        height="10"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="#fff"
                                        strokeWidth="3"
                                    >
                                        <path d="M5 12l5 5L20 7" />
                                    </svg>
                                )}
                            </button>
                            <span
                                style={{
                                    ...slStyles.itemText,
                                    textDecoration:
                                        subtask.status === "DONE"
                                            ? "line-through"
                                            : "none",
                                    color:
                                        subtask.status === "DONE"
                                            ? "#9CA3AF"
                                            : "#1A1A2E",
                                }}
                            >
                                {subtask.title}
                            </span>

                            {/* Nested subtasks */}
                            {subtask.subtasks &&
                                subtask.subtasks.length > 0 && (
                                    <div style={{ marginLeft: "1.5rem", marginTop: "0.5rem", width: "100%" }}>
                                        <SubtaskList
                                            subtasks={subtask.subtasks}
                                            workspaceId={workspaceId}
                                            parentId={subtask.id}
                                            onRefresh={onRefresh}
                                        />
                                    </div>
                                )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

const slStyles: Record<string, React.CSSProperties> = {
    container: {
        marginTop: "0.75rem",
    },
    header: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: "0.375rem",
    },
    toggleBtn: {
        display: "flex",
        alignItems: "center",
        gap: "0.375rem",
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 0,
    },
    headerText: {
        fontSize: "0.8125rem",
        fontWeight: 600,
        color: "#6B7280",
    },
    addBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 2,
        display: "flex",
    },
    progressBar: {
        height: 3,
        background: "#E5E7EB",
        borderRadius: 2,
        marginBottom: "0.5rem",
        overflow: "hidden",
    },
    progressFill: {
        height: "100%",
        background: "#2D8A4E",
        borderRadius: 2,
        transition: "width 0.3s ease",
    },
    addForm: {
        display: "flex",
        gap: "0.25rem",
        marginBottom: "0.5rem",
    },
    addInput: {
        flex: 1,
        padding: "0.375rem 0.5rem",
        borderRadius: "0.375rem",
        border: "1px solid #E5E7EB",
        fontSize: "0.8125rem",
        outline: "none",
    },
    addSubmit: {
        padding: "0.375rem 0.75rem",
        background: "#0056D2",
        color: "#fff",
        border: "none",
        borderRadius: "0.375rem",
        fontSize: "0.8125rem",
        fontWeight: 600,
        cursor: "pointer",
    },
    addCancel: {
        padding: "0.375rem 0.5rem",
        background: "transparent",
        color: "#6B7280",
        border: "1px solid #E5E7EB",
        borderRadius: "0.375rem",
        fontSize: "0.8125rem",
        cursor: "pointer",
    },
    list: {
        display: "flex",
        flexDirection: "column" as const,
        gap: "0.25rem",
    },
    item: {
        display: "flex",
        alignItems: "flex-start",
        gap: "0.5rem",
        padding: "0.375rem 0",
        flexWrap: "wrap" as const,
    },
    checkbox: {
        width: 18,
        height: 18,
        borderRadius: 4,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        flexShrink: 0,
        marginTop: 1,
        padding: 0,
    },
    itemText: {
        fontSize: "0.8125rem",
        lineHeight: "1.4",
        flex: 1,
    },
};
