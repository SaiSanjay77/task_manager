"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";

interface UserResult {
    id: string;
    username: string;
    email: string;
    frequency: number;
    isFrequent: boolean;
}

interface AssignmentSearchProps {
    workspaceId: string;
    selectedUsers: { id: string; username: string; email: string }[];
    onChange: (users: { id: string; username: string; email: string }[]) => void;
}

export default function AssignmentSearch({
    workspaceId,
    selectedUsers,
    onChange,
}: AssignmentSearchProps) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<UserResult[]>([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [loading, setLoading] = useState(false);
    const debounceRef = useRef<NodeJS.Timeout | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const searchUsers = useCallback(
        async (q: string) => {
            setLoading(true);
            try {
                const res = await fetch(
                    `/api/users/search?q=${encodeURIComponent(q)}&workspaceId=${workspaceId}`
                );
                if (res.ok) {
                    const data = await res.json();
                    // Filter out already-selected users
                    const selectedIds = new Set(selectedUsers.map((u) => u.id));
                    setResults(
                        data.filter((u: UserResult) => !selectedIds.has(u.id))
                    );
                }
            } catch {
                // silently fail
            } finally {
                setLoading(false);
            }
        },
        [workspaceId, selectedUsers]
    );

    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            if (showDropdown) {
                searchUsers(query);
            }
        }, 300);
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [query, showDropdown, searchUsers]);

    // Close dropdown on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(e.target as Node)
            ) {
                setShowDropdown(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const handleSelect = (user: UserResult) => {
        onChange([
            ...selectedUsers,
            { id: user.id, username: user.username, email: user.email },
        ]);
        setQuery("");
        setShowDropdown(false);
    };

    const handleRemove = (userId: string) => {
        onChange(selectedUsers.filter((u) => u.id !== userId));
    };

    return (
        <div ref={containerRef} style={asStyles.container}>
            {/* Selected Users as Chips */}
            <div style={asStyles.chipRow}>
                {selectedUsers.map((user) => (
                    <span key={user.id} style={asStyles.chip}>
                        <span style={asStyles.chipAvatar}>
                            {user.username.charAt(0).toUpperCase()}
                        </span>
                        {user.username}
                        <button
                            onClick={() => handleRemove(user.id)}
                            style={asStyles.chipRemove}
                            type="button"
                        >
                            ×
                        </button>
                    </span>
                ))}
            </div>

            {/* Search Input */}
            <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => {
                    setShowDropdown(true);
                    searchUsers(query);
                }}
                placeholder="Search users to assign..."
                style={asStyles.input}
            />

            {/* Dropdown */}
            {showDropdown && (
                <div style={asStyles.dropdown}>
                    {loading && (
                        <div style={asStyles.dropdownItem}>Searching...</div>
                    )}
                    {!loading && results.length === 0 && (
                        <div style={asStyles.dropdownItem}>No users found</div>
                    )}
                    {!loading &&
                        results.map((user) => (
                            <button
                                key={user.id}
                                onClick={() => handleSelect(user)}
                                style={asStyles.dropdownBtn}
                                type="button"
                            >
                                <span style={asStyles.resultAvatar}>
                                    {user.username.charAt(0).toUpperCase()}
                                </span>
                                <div style={asStyles.resultInfo}>
                                    <span style={asStyles.resultName}>
                                        {user.username}
                                    </span>
                                    <span style={asStyles.resultEmail}>
                                        {user.email}
                                    </span>
                                </div>
                                {user.isFrequent && (
                                    <span style={asStyles.freqBadge}>
                                        ⚡ Frequent
                                    </span>
                                )}
                            </button>
                        ))}
                </div>
            )}
        </div>
    );
}

const asStyles: Record<string, React.CSSProperties> = {
    container: {
        position: "relative",
    },
    chipRow: {
        display: "flex",
        flexWrap: "wrap" as const,
        gap: "0.375rem",
        marginBottom: "0.375rem",
    },
    chip: {
        display: "inline-flex",
        alignItems: "center",
        gap: "0.25rem",
        padding: "0.25rem 0.5rem",
        background: "#E8F0FE",
        borderRadius: 20,
        fontSize: "0.8125rem",
        color: "#0056D2",
        fontWeight: 500,
    },
    chipAvatar: {
        width: 18,
        height: 18,
        borderRadius: "50%",
        background: "#0056D2",
        color: "#fff",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "0.625rem",
        fontWeight: 700,
    },
    chipRemove: {
        background: "none",
        border: "none",
        cursor: "pointer",
        fontSize: "1rem",
        color: "#0056D2",
        lineHeight: 1,
        padding: 0,
        marginLeft: 2,
    },
    input: {
        width: "100%",
        padding: "0.5rem 0.75rem",
        border: "1.5px solid #E5E7EB",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        outline: "none",
        background: "#FAFAFA",
        transition: "border-color 0.15s",
    },
    dropdown: {
        position: "absolute" as const,
        top: "100%",
        left: 0,
        right: 0,
        marginTop: 4,
        background: "#fff",
        border: "1px solid #E5E7EB",
        borderRadius: "0.5rem",
        boxShadow: "0 4px 24px rgba(0,0,0,0.12)",
        zIndex: 50,
        maxHeight: 200,
        overflowY: "auto" as const,
    },
    dropdownItem: {
        padding: "0.625rem 0.75rem",
        fontSize: "0.8125rem",
        color: "#6B7280",
    },
    dropdownBtn: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        width: "100%",
        padding: "0.5rem 0.75rem",
        border: "none",
        background: "transparent",
        cursor: "pointer",
        textAlign: "left" as const,
        transition: "background 0.1s",
        fontSize: "0.875rem",
    },
    resultAvatar: {
        width: 28,
        height: 28,
        borderRadius: "50%",
        background: "#0056D2",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "0.75rem",
        fontWeight: 700,
        flexShrink: 0,
    },
    resultInfo: {
        flex: 1,
        display: "flex",
        flexDirection: "column" as const,
    },
    resultName: {
        fontWeight: 600,
        color: "#1A1A2E",
        fontSize: "0.8125rem",
    },
    resultEmail: {
        fontSize: "0.75rem",
        color: "#6B7280",
    },
    freqBadge: {
        fontSize: "0.6875rem",
        fontWeight: 600,
        color: "#D4A017",
        background: "#FFFBEB",
        padding: "0.125rem 0.5rem",
        borderRadius: 10,
        whiteSpace: "nowrap" as const,
    },
};
