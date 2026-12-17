
import { useGlobalLoader } from "./GlobalLoader";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../lib/supabaseClient";
import {
    MessageSquare,
    Search,
    RefreshCw,
    ArrowLeft,
    UserRound,
    CheckCircle,
    XCircle,
    Send,
    Headphones,
    Bot,
    Clock3,
} from "lucide-react";

function ConversationManagement() {
    const { withGlobalLoader } = useGlobalLoader();
    const [conversations, setConversations] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [statusUpdating, setStatusUpdating] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [reply, setReply] = useState("");
    const [sendingReply, setSendingReply] = useState(false);

    const fetchConversations = async () => {
        setLoading(true);
        setError("");

        const { data, error } = await supabase
            .from("conversations")
            .select("id, user_id, title, status, handoff_status, created_at, updated_at")
            .order("updated_at", { ascending: false });

        if (error) {
            setError(error.message);
            setConversations([]);
        } else {
            setConversations(data || []);
        }

        setLoading(false);
    };

    useEffect(() => {
        withGlobalLoader(fetchConversations);

        const channel = supabase
            .channel("admin-conversation-list")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "conversations",
                },
                (payload) => {
                    console.log("Conversation List Event:", payload);
                    fetchConversations();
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
                    console.log("Conversation Message Event:", payload);
                    fetchConversations();
                }
            )
            .subscribe((status) => {
                console.log("Conversation List Status:", status);
            });

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    useEffect(() => {
        if (!selectedConversation?.id) return;

        const channel = supabase
            .channel(`admin-messages-${selectedConversation.id}`)
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "messages",
                    filter: `conversation_id=eq.${selectedConversation.id}`,
                },
                (payload) => {
                    const newMessage = payload.new;

                    setMessages((previous) => {
                        const alreadyExists = previous.some(
                            (message) => message.id === newMessage.id
                        );

                        if (alreadyExists) return previous;

                        return [...previous, newMessage];
                    });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [selectedConversation?.id]);

    const openConversation = async (conversation) => {
        setSelectedConversation(conversation);
        setMessages([]);
        setMessagesLoading(true);
        setError("");
        setSuccess("");

        const { data, error } = await supabase
            .from("messages")
            .select("id, role, content, created_at")
            .eq("conversation_id", conversation.id)
            .order("created_at", { ascending: true });

        if (error) {
            setError(error.message);
        } else {
            setMessages(data || []);
        }

        setMessagesLoading(false);
    };

    const handleToggleStatus = async () => {
        if (!selectedConversation || statusUpdating) return;

        const nextStatus =
            selectedConversation.status === "active" ? "closed" : "active";

        setStatusUpdating(true);
        setError("");
        setSuccess("");

        const { data, error } = await supabase
            .from("conversations")
            .update({
                status: nextStatus,
                updated_at: new Date().toISOString(),
            })
            .eq("id", selectedConversation.id)
            .select("id, user_id, title, status, handoff_status, created_at, updated_at")
            .single();

        if (error) {
            setError(error.message);
        } else {
            setSelectedConversation(data);

            setConversations((previous) =>
                previous.map((conversation) =>
                    conversation.id === data.id ? data : conversation
                )
            );

            setSuccess(`Conversation ${nextStatus} successfully.`);
        }

        setStatusUpdating(false);
    };

    const handleResolveHandoff = async () => {
        if (!selectedConversation) return;

        setError("");
        setSuccess("");

        const { data, error } = await supabase
            .from("conversations")
            .update({
                handoff_status: "resolved",
                updated_at: new Date().toISOString(),
            })
            .eq("id", selectedConversation.id)
            .select("id, user_id, title, status, handoff_status, created_at, updated_at")
            .single();

        if (error) {
            setError(error.message);
            return;
        }

        setSelectedConversation(data);

        setConversations((previous) =>
            previous.map((conversation) =>
                conversation.id === data.id ? data : conversation
            )
        );

        setSuccess("Human support request resolved successfully.");
    };

    const handleSendReply = async (e) => {
        e.preventDefault();

        const messageContent = reply.trim();

        if (!messageContent || !selectedConversation || sendingReply) return;

        if (selectedConversation.status !== "active") {
            setError("Please reopen this conversation before replying.");
            return;
        }

        setSendingReply(true);
        setError("");
        setSuccess("");

        const { data, error } = await supabase
            .from("messages")
            .insert({
                conversation_id: selectedConversation.id,
                role: "admin",
                content: messageContent,
            })
            .select("id, role, content, created_at")
            .single();

        if (error) {
            setError(error.message);
            setSendingReply(false);
            return;
        }

        setMessages((previous) => {
            const alreadyExists = previous.some(
                (message) => message.id === data.id
            );

            if (alreadyExists) return previous;

            return [...previous, data];
        });

        setReply("");

        const updatedAt = new Date().toISOString();

        const { error: updateError } = await supabase
            .from("conversations")
            .update({ updated_at: updatedAt })
            .eq("id", selectedConversation.id);

        if (updateError) {
            setError("Reply sent, but conversation timestamp could not be updated.");
        } else {
            setSuccess("Reply sent successfully.");

            setConversations((previous) =>
                previous.map((conversation) =>
                    conversation.id === selectedConversation.id
                        ? { ...conversation, updated_at: updatedAt }
                        : conversation
                )
            );

            setSelectedConversation((previous) => ({
                ...previous,
                updated_at: updatedAt,
            }));
        }

        setSendingReply(false);
    };

    const pendingRequests = conversations.filter(
        (conversation) => conversation.handoff_status === "pending"
    ).length;

    const filteredConversations = conversations.filter((conversation) => {
        const term = search.toLowerCase();

        return (
            (conversation.title || "").toLowerCase().includes(term) ||
            conversation.user_id.toLowerCase().includes(term) ||
            conversation.status.toLowerCase().includes(term)
        );
    });

    const formatDate = (date) => new Date(date).toLocaleString();

    return (
        <div className="w-full min-w-0 space-y-4 overflow-x-hidden sm:space-y-6">
            {/* Section Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-violet-400">
                        <MessageSquare size={14} />
                        Support Center
                    </div>

                    <h2 className="text-xl font-bold text-white sm:text-2xl">
                        Conversation Management
                    </h2>

                    <p className="mt-1 text-sm text-slate-400">
                        Review customer conversations and support messages.
                    </p>

                    {pendingRequests > 0 && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="mt-3 inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/[0.08] px-3 py-2 text-sm font-semibold text-amber-300"
                        >
                            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                            {pendingRequests} Pending Human Support Request
                            {pendingRequests > 1 ? "s" : ""}
                        </motion.div>
                    )}
                </div>

                <button
                    onClick={() => withGlobalLoader(fetchConversations)}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-200 transition-all hover:bg-violet-500/20 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* Notifications */}
            <AnimatePresence mode="wait">
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300"
                    >
                        {error}
                    </motion.div>
                )}

                {success && (
                    <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
                    >
                        {success}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Conversation Detail */}
            <AnimatePresence mode="wait">
                {selectedConversation ? (
                    <motion.div
                        key="conversation-detail"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11182c]/90 shadow-2xl shadow-black/20 backdrop-blur-xl"
                    >
                        {/* Detail Header */}
                        <div className="flex flex-col items-stretch gap-3 border-b border-white/[0.08] p-3 sm:flex-row sm:flex-wrap sm:items-center sm:p-5">
                            <button
                                onClick={() => {
                                    setSelectedConversation(null);
                                    setMessages([]);
                                    setError("");
                                    setSuccess("");
                                }}
                                className="rounded-xl border border-white/10 bg-white/[0.05] p-2.5 text-slate-300 transition hover:border-violet-400/30 hover:bg-violet-500/10 hover:text-violet-200"
                                aria-label="Back to conversations"
                            >
                                <ArrowLeft size={18} />
                            </button>

                            <div className="min-w-0 flex-1">
                                <h3 className="truncate font-semibold text-white">
                                    {selectedConversation.title || "New Conversation"}
                                </h3>
                                <p className="mt-1 truncate text-xs text-slate-500">
                                    Customer ID: {selectedConversation.user_id}
                                </p>
                            </div>

                            <span
                                className={`rounded-full border px-3 py-1 text-xs font-semibold ${selectedConversation.status === "active"
                                    ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                                    : "border-slate-400/20 bg-slate-400/10 text-slate-400"
                                    }`}
                            >
                                {selectedConversation.status}
                            </span>

                            <button
                                onClick={() => withGlobalLoader(handleToggleStatus)}
                                disabled={statusUpdating}
                                className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-white transition disabled:opacity-50 sm:w-auto sm:px-4 sm:text-sm ${selectedConversation.status === "active"
                                    ? "bg-red-500/15 text-red-300 hover:bg-red-500/25"
                                    : "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                    }`}
                            >
                                {selectedConversation.status === "active" ? (
                                    <XCircle size={16} />
                                ) : (
                                    <CheckCircle size={16} />
                                )}

                                {statusUpdating
                                    ? "Updating..."
                                    : selectedConversation.status === "active"
                                        ? "Close"
                                        : "Reopen"}
                            </button>

                            {selectedConversation.handoff_status === "pending" && (
                                <button
                                    onClick={() => withGlobalLoader(handleResolveHandoff)}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500/15 px-3 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 sm:w-auto sm:px-4 sm:text-sm"
                                >
                                    <CheckCircle size={16} />
                                    Resolve Request
                                </button>
                            )}
                        </div>

                        {/* Messages */}
                        <div className="chat-scroll max-h-[600px] min-h-[300px] space-y-4 overflow-y-auto overflow-x-hidden bg-[#0b1020]/70 p-3 sm:space-y-5 sm:p-6">
                            {messagesLoading ? (
                                <div className="flex justify-center py-12">
                                    <RefreshCw className="animate-spin text-violet-400" />
                                </div>
                            ) : messages.length === 0 ? (
                                <p className="py-10 text-center text-sm text-slate-500">
                                    No messages found.
                                </p>
                            ) : (
                                messages.map((message) => (
                                    <motion.div
                                        key={message.id}
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.25 }}
                                        className={`flex items-start gap-3 ${message.role === "user"
                                            ? "justify-end"
                                            : "justify-start"
                                            }`}
                                    >
                                        {message.role !== "user" && (
                                            <div
                                                className={`rounded-xl border p-2 ${message.role === "admin"
                                                    ? "border-violet-400/20 bg-violet-500/15 text-violet-300"
                                                    : "border-blue-400/20 bg-blue-500/15 text-blue-300"
                                                    }`}
                                            >
                                                {message.role === "admin" ? (
                                                    <UserRound size={17} />
                                                ) : (
                                                    <Bot size={17} />
                                                )}
                                            </div>
                                        )}

                                        <div
                                            className={`min-w-0 max-w-[88%] break-words rounded-2xl px-3 py-3 shadow-lg sm:max-w-[75%] sm:px-4 ${message.role === "user"
                                                ? "rounded-tr-sm bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-violet-950/20"
                                                : message.role === "admin"
                                                    ? "rounded-tl-sm border border-violet-400/20 bg-violet-500/10 text-violet-50"
                                                    : "rounded-tl-sm border border-white/[0.08] bg-[#172138] text-slate-200"
                                                }`}
                                        >
                                            <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                                {message.content}
                                            </p>
                                            <p
                                                className={`mt-2 text-[10px] ${message.role === "user"
                                                    ? "text-violet-200"
                                                    : "text-slate-500"
                                                    }`}
                                            >
                                                {formatDate(message.created_at)}
                                            </p>
                                        </div>

                                        {message.role === "user" && (
                                            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-2 text-slate-400">
                                                <UserRound size={17} />
                                            </div>
                                        )}
                                    </motion.div>
                                ))
                            )}
                        </div>

                        {/* Reply Form */}
                        <form
                            onSubmit={(event) =>
                                withGlobalLoader(() => handleSendReply(event))
                            }
                            className="flex w-full min-w-0 flex-col gap-3 border-t border-white/[0.08] bg-[#11182c] p-3 sm:flex-row sm:p-4"
                        >
                            <input
                                type="text"
                                value={reply}
                                onChange={(e) => setReply(e.target.value)}
                                placeholder={
                                    selectedConversation.status === "active"
                                        ? "Type your reply..."
                                        : "Reopen conversation to reply"
                                }
                                disabled={
                                    sendingReply ||
                                    selectedConversation.status !== "active"
                                }
                                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0b1020] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                            />

                            <button
                                type="submit"
                                disabled={
                                    sendingReply ||
                                    !reply.trim() ||
                                    selectedConversation.status !== "active"
                                }
                                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <Send size={16} />
                                {sendingReply ? "Sending..." : "Send Reply"}
                            </button>
                        </form>
                    </motion.div>
                ) : (
                    /* Conversation List */
                    <motion.div
                        key="conversation-list"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11182c]/90 shadow-2xl shadow-black/20 backdrop-blur-xl"
                    >
                        <div className="border-b border-white/[0.08] p-4">
                            <div className="relative">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                                />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search by title, customer ID or status..."
                                    className="w-full rounded-xl border border-white/10 bg-[#0b1020] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/10"
                                />
                            </div>
                        </div>

                        {loading ? (
                            <div className="flex justify-center py-12">
                                <RefreshCw className="animate-spin text-violet-400" />
                            </div>
                        ) : filteredConversations.length === 0 ? (
                            <div className="flex flex-col items-center py-14 text-center">
                                <div className="mb-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-slate-500">
                                    <MessageSquare size={25} />
                                </div>
                                <p className="text-sm font-medium text-slate-300">
                                    No conversations found
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Try another search or refresh the list.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-white/[0.06]">
                                {filteredConversations.map((conversation, index) => (
                                    <motion.button
                                        key={conversation.id}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{
                                            duration: 0.25,
                                            delay: Math.min(index * 0.035, 0.3),
                                        }}
                                        onClick={() =>
                                            withGlobalLoader(() => openConversation(conversation))
                                        }
                                        className="flex w-full min-w-0 flex-col items-stretch gap-3 overflow-hidden p-3 text-left transition-colors duration-200 hover:bg-violet-500/[0.06] sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 sm:p-5"
                                    >
                                        <div className="rounded-xl border border-violet-400/15 bg-violet-500/10 p-3 text-violet-300">
                                            <MessageSquare size={20} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <h3 className="truncate text-sm font-semibold text-white">
                                                {conversation.title || "New Conversation"}
                                            </h3>
                                            <p className="mt-1 truncate text-xs text-slate-500">
                                                Customer ID: {conversation.user_id}
                                            </p>
                                            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                                <Clock3 size={12} />
                                                Updated: {formatDate(conversation.updated_at)}
                                            </p>
                                        </div>

                                        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
                                            <span
                                                className={`rounded-full border px-3 py-1 text-xs font-semibold ${conversation.status === "active"
                                                    ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                                                    : "border-slate-400/20 bg-slate-400/10 text-slate-400"
                                                    }`}
                                            >
                                                {conversation.status}
                                            </span>

                                            {conversation.handoff_status === "pending" && (
                                                <span className="flex items-center gap-1.5 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
                                                    <Headphones size={12} />
                                                    Human Support Pending
                                                </span>
                                            )}

                                            {conversation.handoff_status === "resolved" && (
                                                <span className="rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-xs font-semibold text-blue-300">
                                                    Support Resolved
                                                </span>
                                            )}
                                        </div>
                                    </motion.button>
                                ))}
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default ConversationManagement;
