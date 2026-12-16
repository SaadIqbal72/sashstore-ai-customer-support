
import { useEffect, useState } from "react";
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
} from "lucide-react";

function AdminDashboard({ user, onLogout }) {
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
        fetchStats();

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
        },
        {
            title: "Total Conversations",
            value: stats.conversations,
            icon: MessageSquare,
        },
        {
            title: "Total Messages",
            value: stats.messages,
            icon: MessagesSquare,
        },
    ];

    return (
        <div className="min-h-screen bg-slate-100">
            <header className="flex items-center justify-between bg-slate-900 px-6 py-5 text-white">
                <div className="flex items-center gap-3">
                    <ShieldCheck size={28} />
                    <div>
                        <h1 className="text-xl font-bold">NovaStore Admin</h1>
                        <p className="text-xs text-slate-300">
                            Customer Support Dashboard
                        </p>
                    </div>
                </div>

                <button
                    onClick={onLogout}
                    className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm hover:bg-white/20"
                >
                    <LogOut size={16} />
                    Logout
                </button>
            </header>

            <main className="mx-auto max-w-7xl p-6">
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900">
                            Dashboard Overview
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Welcome, {user?.email}
                        </p>
                    </div>

                    <button
                        onClick={fetchStats}
                        disabled={loading}
                        className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                        <RefreshCw size={16} />
                        Refresh Stats
                    </button>
                </div>

                {error && (
                    <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <div className="grid gap-5 md:grid-cols-3">
                    {statCards.map(({ title, value, icon: Icon }) => (
                        <div
                            key={title}
                            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-slate-500">
                                    {title}
                                </p>
                                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                                    <Icon size={22} />
                                </div>
                            </div>

                            <p className="mt-5 text-3xl font-bold text-slate-900">
                                {loading ? "..." : value}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="mt-10">
                    <ConversationManagement />
                </div>
                <div className="mt-10">
                    <CustomerManagement />
                </div>
            </main>
        </div>
    );
}

export default AdminDashboard;
