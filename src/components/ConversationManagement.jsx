
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import {
    MessageSquare,
    Search,
    RefreshCw,
    ArrowLeft,
    UserRound,
    Bot,
    CheckCircle,
    XCircle,
    Send,
} from "lucide-react";

function ConversationManagement() {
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
        fetchConversations();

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

    const formatDate = (date) =>
        new Date(date).toLocaleString();

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">
                        Conversation Management
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Review customer conversations and support messages.
                    </p>
                    {pendingRequests > 0 && (
                        <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700">
                            <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                            {pendingRequests} Pending Human Support Request
                            {pendingRequests > 1 ? "s" : ""}
                        </div>
                    )}
                </div>

                <button
                    onClick={fetchConversations}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {success && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                    {success}
                </div>
            )}

            {selectedConversation ? (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-5">
                        <button
                            onClick={() => {
                                setSelectedConversation(null);
                                setMessages([]);
                                setError("");
                                setSuccess("");
                            }}
                            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
                            aria-label="Back to conversations"
                        >
                            <ArrowLeft size={18} />
                        </button>

                        <div className="min-w-0 flex-1">
                            <h3 className="truncate font-semibold text-slate-900">
                                {selectedConversation.title || "New Conversation"}
                            </h3>
                            <p className="text-xs text-slate-500">
                                Customer ID: {selectedConversation.user_id}
                            </p>
                        </div>

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${selectedConversation.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                            }`}>
                            {selectedConversation.status}
                        </span>

                        <button
                            onClick={handleToggleStatus}
                            disabled={statusUpdating}
                            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 ${selectedConversation.status === "active"
                                ? "bg-red-600 hover:bg-red-700"
                                : "bg-emerald-600 hover:bg-emerald-700"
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
                                    ? "Close Conversation"
                                    : "Reopen Conversation"}
                        </button>

                        {selectedConversation.handoff_status === "pending" && (
    <button
        onClick={handleResolveHandoff}
        className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
    >
        <CheckCircle size={16} />
        Resolve Request
    </button>
)}
                    </div>

                    <div className="max-h-[600px] min-h-[300px] space-y-5 overflow-y-auto bg-slate-50 p-5">
                        {messagesLoading ? (
                            <p className="py-10 text-center text-sm text-slate-500">
                                Loading messages...
                            </p>
                        ) : messages.length === 0 ? (
                            <p className="py-10 text-center text-sm text-slate-500">
                                No messages found.
                            </p>
                        ) : (
                            messages.map((message) => (
                                <div
                                    key={message.id}
                                    className={`flex items-start gap-3 ${message.role === "user" ? "justify-end" : "justify-start"
                                        }`}
                                >
                                    {message.role === "admin" && (
                                        <div className="rounded-lg bg-purple-100 p-2 text-purple-700">
                                            <UserRound size={17} />
                                        </div>
                                    )}

                                    <div
                                        className={`max-w-[80%] rounded-2xl px-4 py-3 ${message.role === "user"
                                            ? "bg-slate-900 text-white"
                                            : message.role === "admin"
                                                ? "bg-indigo-600 text-white"
                                                : "border border-slate-200 bg-white text-slate-700"
                                            }`}
                                    >
                                        <p className="whitespace-pre-wrap text-sm leading-6">
                                            {message.content}
                                        </p>
                                        <p
                                            className={`mt-2 text-[10px] ${message.role === "user" || message.role === "admin"
                                                ? "text-indigo-200"
                                                : "text-slate-400"
                                                }`}
                                        >
                                            {formatDate(message.created_at)}
                                        </p>
                                    </div>

                                    {message.role === "user" && (
                                        <div className="rounded-lg bg-slate-200 p-2 text-slate-600">
                                            <UserRound size={17} />
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>

                    <form
                        onSubmit={handleSendReply}
                        className="flex flex-col gap-3 border-t border-slate-200 bg-white p-4 sm:flex-row"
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
                                sendingReply || selectedConversation.status !== "active"
                            }
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-400 disabled:bg-slate-100"
                        />

                        <button
                            type="submit"
                            disabled={
                                sendingReply ||
                                !reply.trim() ||
                                selectedConversation.status !== "active"
                            }
                            className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Send size={16} />
                            {sendingReply ? "Sending..." : "Send Reply"}
                        </button>
                    </form>
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 p-4">
                        <div className="relative">
                            <Search
                                size={17}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search by title, customer ID or status..."
                                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-400"
                            />
                        </div>
                    </div>

                    {loading ? (
                        <p className="p-10 text-center text-sm text-slate-500">
                            Loading conversations...
                        </p>
                    ) : filteredConversations.length === 0 ? (
                        <p className="p-10 text-center text-sm text-slate-500">
                            No conversations found.
                        </p>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {filteredConversations.map((conversation) => (
                                <button
                                    key={conversation.id}
                                    onClick={() => openConversation(conversation)}
                                    className="flex w-full flex-wrap items-center gap-4 p-5 text-left transition hover:bg-slate-50"
                                >
                                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                                        <MessageSquare size={20} />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <h3 className="truncate text-sm font-semibold text-slate-900">
                                            {conversation.title || "New Conversation"}
                                        </h3>
                                        <p className="mt-1 truncate text-xs text-slate-500">
                                            Customer ID: {conversation.user_id}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            Updated: {formatDate(conversation.updated_at)}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${conversation.status === "active"
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-slate-100 text-slate-600"
                                            }`}>
                                            {conversation.status}
                                        </span>

                                        {conversation.handoff_status === "pending" && (
                                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                                                Human Support Pending
                                            </span>
                                        )}

                                        {conversation.handoff_status === "resolved" && (
                                            <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                                                Support Resolved
                                            </span>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default ConversationManagement;
