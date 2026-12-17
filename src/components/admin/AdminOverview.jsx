
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabaseClient";
import { useGlobalLoader } from "../../components/GlobalLoader";
import {
    Users,
    MessageSquare,
    MessagesSquare,
    RefreshCw,
    Activity,
    Sparkles,
} from "lucide-react";

export default function AdminOverview({ user }) {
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
                fetchStats
            )
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "messages",
                },
                fetchStats
            )
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "user_roles",
                },
                fetchStats
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const cards = [
        {
            title: "Total Customers",
            value: stats.customers,
            description: "Registered customers",
            icon: Users,
            color: "text-violet-300",
            bg: "bg-violet-500/15",
        },
        {
            title: "Total Conversations",
            value: stats.conversations,
            description: "Customer support chats",
            icon: MessageSquare,
            color: "text-blue-300",
            bg: "bg-blue-500/15",
        },
        {
            title: "Total Messages",
            value: stats.messages,
            description: "Messages exchanged",
            icon: MessagesSquare,
            color: "text-cyan-300",
            bg: "bg-cyan-500/15",
        },
    ];

    return (
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"
            >
                <div>
                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-400">
                        <Sparkles size={14} />
                        Admin Workspace
                    </div>

                    <h1 className="text-2xl font-bold text-white sm:text-3xl">
                        Dashboard Overview
                    </h1>

                    <p className="mt-2 text-sm text-slate-400">
                        Welcome back,{" "}
                        <span className="text-violet-300">
                            {user?.email}
                        </span>
                    </p>
                </div>

                <button
                    onClick={() => withGlobalLoader(fetchStats)}
                    disabled={loading}
                    className="flex w-fit items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh Stats
                </button>
            </motion.div>

            {error && (
                <div className="mb-6 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300">
                    {error}
                </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {cards.map(({ title, value, description, icon: Icon, color, bg }, index) => (
                    <motion.div
                        key={title}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        whileHover={{ y: -5 }}
                        className="rounded-2xl border border-white/[0.08] bg-[#11182c]/80 p-6 shadow-xl shadow-black/10 backdrop-blur-xl"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-400">{title}</p>
                                <p className="mt-2 text-xs text-slate-500">
                                    {description}
                                </p>
                            </div>

                            <div className={`rounded-xl p-3 ${bg} ${color}`}>
                                <Icon size={23} />
                            </div>
                        </div>

                        <div className="mt-7 flex items-end justify-between">
                            <motion.p
                                key={loading ? "loading" : value}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="text-4xl font-bold tabular-nums text-white"
                            >
                                {loading ? "..." : value.toLocaleString()}
                            </motion.p>

                            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                                <Activity size={13} />
                                Live data
                            </div>
                        </div>

                        <div className="mt-5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: "100%" }}
                                transition={{ duration: 1, delay: 0.3 + index * 0.1 }}
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-400"
                            />
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
}
