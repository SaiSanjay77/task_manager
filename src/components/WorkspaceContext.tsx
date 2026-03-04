"use client";

import React, { createContext, useContext, useState } from "react";
import { useSearchParams } from "next/navigation";

interface WorkspaceContextValue {
    activeWorkspaceId: string | null;
    setActiveWorkspaceId: (id: string | null) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
    activeWorkspaceId: null,
    setActiveWorkspaceId: () => { },
});

export function useWorkspace() {
    return useContext(WorkspaceContext);
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
    const searchParams = useSearchParams();
    const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(
        searchParams.get("ws")
    );

    return (
        <WorkspaceContext.Provider
            value={{ activeWorkspaceId, setActiveWorkspaceId }}
        >
            {children}
        </WorkspaceContext.Provider>
    );
}
