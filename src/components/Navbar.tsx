"use client";

import React from "react";
import InboxPopover from "./InboxPopover";

export default function Navbar() {
    return (
        <header style={navStyles.header}>
            <div style={navStyles.left}>
                {/* Search or page context could go here if needed later */}
            </div>
            <div style={navStyles.right}>
                <InboxPopover />
                
                {/* Optional separated help or settings icon could be added here in the future */}
            </div>
        </header>
    );
}

const navStyles: Record<string, React.CSSProperties> = {
    header: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0.75rem 2rem",
        background: "rgba(255, 255, 255, 0.8)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(229, 231, 235, 0.5)",
        position: "sticky",
        top: 0,
        zIndex: 40,
        minHeight: 56,
    },
    left: {
        display: "flex",
        alignItems: "center",
        flex: 1,
    },
    right: {
        display: "flex",
        alignItems: "center",
        gap: "1rem",
    },
};
