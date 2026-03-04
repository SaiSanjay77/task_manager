"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, email, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Registration failed");
                setLoading(false);
                return;
            }

            // Auto-login after successful registration
            const loginResult = await signIn("credentials", {
                email,
                password,
                redirect: false,
            });

            if (loginResult?.error) {
                router.push("/login");
            } else {
                router.push("/dashboard");
                router.refresh();
            }
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.wrapper}>
            <div style={styles.card}>
                {/* Brand Header */}
                <div style={styles.header}>
                    <div style={styles.logoIcon}>
                        <svg
                            width="32"
                            height="32"
                            viewBox="0 0 32 32"
                            fill="none"
                        >
                            <rect
                                width="32"
                                height="32"
                                rx="8"
                                fill="#0056D2"
                            />
                            <path
                                d="M10 16L14 20L22 12"
                                stroke="white"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </div>
                    <h1 style={styles.title}>Create your account</h1>
                    <p style={styles.subtitle}>
                        Get started with TaskFlow for free
                    </p>
                </div>

                {/* Error Message */}
                {error && (
                    <div style={styles.errorBox}>
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="#D93025"
                        >
                            <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm0 10.5a.75.75 0 110-1.5.75.75 0 010 1.5zM8.75 7.25a.75.75 0 01-1.5 0v-2.5a.75.75 0 011.5 0v2.5z" />
                        </svg>
                        <span>{error}</span>
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} style={styles.form}>
                    <div style={styles.field}>
                        <label htmlFor="username" style={styles.label}>
                            Username
                        </label>
                        <input
                            id="username"
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="johndoe"
                            required
                            minLength={3}
                            style={styles.input}
                        />
                    </div>

                    <div style={styles.field}>
                        <label htmlFor="email" style={styles.label}>
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            required
                            style={styles.input}
                        />
                    </div>

                    <div style={styles.field}>
                        <label htmlFor="password" style={styles.label}>
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="At least 6 characters"
                            required
                            minLength={6}
                            style={styles.input}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            ...styles.button,
                            opacity: loading ? 0.7 : 1,
                            cursor: loading ? "not-allowed" : "pointer",
                        }}
                    >
                        {loading ? (
                            <span style={styles.spinner} />
                        ) : (
                            "Create Account"
                        )}
                    </button>
                </form>

                {/* Footer Link */}
                <p style={styles.footer}>
                    Already have an account?{" "}
                    <Link href="/login" style={styles.link}>
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    wrapper: {
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #F5F7F8 0%, #E8F0FE 100%)",
        padding: "1rem",
    },
    card: {
        width: "100%",
        maxWidth: 420,
        background: "#FFFFFF",
        borderRadius: "1rem",
        boxShadow:
            "0 20px 60px rgba(0, 0, 0, 0.08), 0 4px 16px rgba(0, 0, 0, 0.04)",
        padding: "2.5rem 2rem",
    },
    header: {
        textAlign: "center" as const,
        marginBottom: "1.5rem",
    },
    logoIcon: {
        display: "inline-flex",
        marginBottom: "1rem",
    },
    title: {
        fontSize: "1.5rem",
        fontWeight: 700,
        color: "#1A1A2E",
        margin: 0,
    },
    subtitle: {
        fontSize: "0.875rem",
        color: "#6B7280",
        marginTop: "0.25rem",
    },
    errorBox: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        padding: "0.75rem 1rem",
        background: "#FEF2F2",
        border: "1px solid #FECACA",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        color: "#D93025",
        marginBottom: "1rem",
    },
    form: {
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
    },
    input: {
        padding: "0.625rem 0.875rem",
        border: "1.5px solid #E5E7EB",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        color: "#1A1A2E",
        background: "#FAFAFA",
        outline: "none",
        transition: "border-color 0.2s, box-shadow 0.2s",
    },
    button: {
        marginTop: "0.5rem",
        padding: "0.75rem",
        background: "#0056D2",
        color: "#FFFFFF",
        border: "none",
        borderRadius: "0.5rem",
        fontSize: "0.9375rem",
        fontWeight: 600,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: 44,
    },
    spinner: {
        display: "inline-block",
        width: 20,
        height: 20,
        border: "2px solid rgba(255,255,255,0.3)",
        borderTopColor: "#fff",
        borderRadius: "50%",
        animation: "spin 0.6s linear infinite",
    },
    footer: {
        textAlign: "center" as const,
        marginTop: "1.5rem",
        fontSize: "0.875rem",
        color: "#6B7280",
    },
    link: {
        color: "#0056D2",
        fontWeight: 600,
        textDecoration: "none",
    },
};
