
import { useGlobalLoader } from "./GlobalLoader";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "../lib/supabaseClient";
import ConversationManagement from "./ConversationManagement";
import CustomerManagement from "./CustomerManagement";
import {
    Users,
    MessageSquare,
    MessagesSquare,
    RefreshCw,
    LogOut,
    ShieldCheck,
    Activity,
    Sparkles,
} from "lucide-react";

function AdminDashboard({ user, onLogout }) {
    const { withGlobalLoader } = useGlobalLoader();
    const [stats, setStats] = useState({
        customers: 0,
        conversations: 0,
        messages: 0,
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchStats = async () => {
        setLoading(true);
        setError("");

        try {
            const [usersResult, conversationsResult, messagesResult] =
                await Promise.all([
                    supabase
                        .from("user_roles")
                        .select("user_id", { count: "exact", head: true })
                        .eq("role", "customer"),

                    supabase
                        .from("conversations")
                        .select("id", { count: "exact", head: true }),

                    supabase
                        .from("messages")
                        .select("id", { count: "exact", head: true }),
                ]);

            if (usersResult.error) throw usersResult.error;
            if (conversationsResult.error) throw conversationsResult.error;
            if (messagesResult.error) throw messagesResult.error;

            setStats({
                customers: usersResult.count ?? 0,
                conversations: conversationsResult.count ?? 0,
                messages: messagesResult.count ?? 0,
            });
        } catch (err) {
            setError(err.message || "Unable to load dashboard statistics.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        withGlobalLoader(fetchStats);

        const channel = supabase
            .channel("admin-dashboard-realtime")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "conversations",
                },
                (payload) => {
                    console.log("Conversation Event:", payload);
                    fetchStats();
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "messages",
                },
                (payload) => {
                    console.log("Message Event:", payload);
                    fetchStats();
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "user_roles",
                },
                (payload) => {
                    console.log("USER ROLES REALTIME EVENT:", payload);
                    fetchStats();
                }
            )
            .subscribe((status, err) => {
                console.log("Dashboard Realtime Status:", status);

                if (err) {
                    console.error("Realtime Error:", err);
                }
            });

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const statCards = [
        {
            title: "Total Customers",
            value: stats.customers,
            icon: Users,
            description: "Registered customers",
            iconColor: "text-violet-300",
            iconBg: "bg-violet-500/15",
            glow: "from-violet-500/20",
        },
        {
            title: "Total Conversations",
            value: stats.conversations,
            icon: MessageSquare,
            description: "Customer support chats",
            iconColor: "text-blue-300",
            iconBg: "bg-blue-500/15",
            glow: "from-blue-500/20",
        },
        {
            title: "Total Messages",
            value: stats.messages,
            icon: MessagesSquare,
            description: "Messages exchanged",
            iconColor: "text-cyan-300",
            iconBg: "bg-cyan-500/15",
            glow: "from-cyan-500/20",
        },
    ];

    return (
        <div className="min-h-screen bg-[#080b18] text-slate-100">
            {/* Background Effects */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div className="animate-ambient absolute -left-40 -top-40 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />
                <div className="animate-ambient absolute -right-40 top-1/3 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />
            </div>

            {/* Header */}
            <motion.header
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="relative z-10 border-b border-white/[0.08] bg-[#0d1224]/80 px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-8"
            >
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/30 to-blue-500/20 text-violet-200 shadow-lg shadow-violet-950/30">
                            <ShieldCheck size={23} />
                        </div>

                        <div>
                            <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                                SASH <span className="text-violet-400">Admin</span>
                            </h1>
                            <p className="text-[11px] text-slate-400 sm:text-xs">
                                Customer Support Dashboard
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2 sm:flex">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                            <span className="text-xs font-medium text-emerald-300">
                                System Online
                            </span>
                        </div>

                        <button
                            onClick={onLogout}
                            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5 text-sm font-medium text-slate-300 transition-all duration-300 hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-300 sm:px-4"
                        >
                            <LogOut size={16} />
                            <span className="hidden sm:inline">Logout</span>
                        </button>
                    </div>
                </div>
            </motion.header>

            <main className="relative z-10 mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
                {/* Dashboard Heading */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"
                >
                    <div>
                        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-400">
                            <Sparkles size={14} />
                            Admin Workspace
                        </div>

                        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                            Dashboard Overview
                        </h2>

                        <p className="mt-2 text-sm text-slate-400">
                            Welcome back,{" "}
                            <span className="font-medium text-violet-300">
                                {user?.email}
                            </span>
                        </p>
                    </div>

                    <button
                        onClick={() => withGlobalLoader(fetchStats)}
                        disabled={loading}
                        className="flex w-fit items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-200 transition-all duration-300 hover:border-violet-400/40 hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh Stats
                    </button>
                </motion.div>

                {/* Error */}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-6 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300"
                    >
                        {error}
                    </motion.div>
                )}

                {/* Statistics */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {statCards.map(
                        (
                            {
                                title,
                                value,
                                icon: Icon,
                                description,
                                iconColor,
                                iconBg,
                                glow,
                            },
                            index
                        ) => (
                            <motion.div
                                key={title}
                                initial={{ opacity: 0, y: 25 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.5,
                                    delay: 0.15 + index * 0.1,
                                }}
                                whileHover={{ y: -5 }}
                                className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11182c]/80 p-5 shadow-xl shadow-black/10 backdrop-blur-xl transition-colors duration-300 hover:border-violet-400/25 sm:p-6"
                            >
                                <div
                                    className={`pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-gradient-to-br ${glow} to-transparent opacity-60 blur-2xl transition-opacity duration-300 group-hover:opacity-100`}
                                />

                                <div className="relative flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-slate-400">
                                            {title}
                                        </p>
                                        <p className="mt-2 text-xs text-slate-500">
                                            {description}
                                        </p>
                                    </div>

                                    <div
                                        className={`rounded-xl ${iconBg} p-3 ${iconColor}`}
                                    >
                                        <Icon size={23} />
                                    </div>
                                </div>

                                <div className="relative mt-7 flex items-end justify-between">
                                    <motion.p
                                        key={loading ? "loading" : value}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-3xl font-bold tabular-nums tracking-tight text-white sm:text-4xl"
                                    >
                                        {loading ? "..." : value.toLocaleString()}
                                    </motion.p>

                                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                                        <Activity size={13} />
                                        Live data
                                    </div>
                                </div>

                                <div className="mt-5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: "100%" }}
                                        transition={{
                                            duration: 1,
                                            delay: 0.4 + index * 0.15,
                                        }}
                                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-400"
                                    />
                                </div>
                            </motion.div>
                        )
                    )}
                </div>

                {/* Conversation Management */}
                <motion.section
                    initial={{ opacity: 0, y: 25 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.45 }}
                    className="mt-10"
                >
                    <ConversationManagement />
                </motion.section>

                {/* Customer Management */}
                <motion.section
                    initial={{ opacity: 0, y: 25 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.55 }}
                    className="mt-10"
                >
                    <CustomerManagement />
                </motion.section>
            </main>
        </div>
    );
}

export default AdminDashboard;
