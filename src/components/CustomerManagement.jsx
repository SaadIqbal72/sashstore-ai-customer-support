
import { useGlobalLoader } from "./GlobalLoader";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../lib/supabaseClient";
import {
    Users,
    Search,
    RefreshCw,
    MessageSquare,
    CalendarDays,
    Eye,
    ArrowLeft,
    UserRound,
    Bot,
    MessagesSquare,
    Ban,
    CheckCircle2,
    Clock3,
    ShieldCheck,
} from "lucide-react";

function CustomerManagement() {
    const { withGlobalLoader } = useGlobalLoader();

    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [customerConversations, setCustomerConversations] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [messages, setMessages] = useState([]);

    const [detailsLoading, setDetailsLoading] = useState(false);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [updatingCustomerId, setUpdatingCustomerId] = useState(null);
    const [customerToUpdate, setCustomerToUpdate] = useState(null);

    const fetchCustomers = async () => {
        setLoading(true);
        setError("");

        try {
            const { data: profiles, error: profilesError } = await supabase
                .from("profiles")
                .select("user_id, email, created_at, account_status")
                .order("created_at", { ascending: false });

            if (profilesError) throw profilesError;

            const customerIds = (profiles || []).map(
                (customer) => customer.user_id
            );

            let conversations = [];

            if (customerIds.length > 0) {
                const { data, error: conversationsError } = await supabase
                    .from("conversations")
                    .select("id, user_id")
                    .in("user_id", customerIds);

                if (conversationsError) throw conversationsError;

                conversations = data || [];
            }

            const conversationCounts = {};

            conversations.forEach((conversation) => {
                conversationCounts[conversation.user_id] =
                    (conversationCounts[conversation.user_id] || 0) + 1;
            });

            setCustomers(
                (profiles || []).map((customer) => ({
                    ...customer,
                    totalConversations:
                        conversationCounts[customer.user_id] || 0,
                }))
            );
        } catch (err) {
            setError(err.message || "Unable to load customers.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        withGlobalLoader(fetchCustomers);
    }, []);

    const handleToggleAccountStatus = (customer) => {
        setCustomerToUpdate(customer);
    };

    const confirmAccountStatusChange = async () => {
        if (!customerToUpdate) return;

        const customer = customerToUpdate;
        const currentStatus = customer.account_status || "active";
        const nextStatus = currentStatus === "active" ? "suspended" : "active";

        setUpdatingCustomerId(customer.user_id);
        setError("");

        try {
            const { data, error } = await supabase
                .from("profiles")
                .update({ account_status: nextStatus })
                .eq("user_id", customer.user_id)
                .select("user_id, email, created_at, account_status")
                .single();

            if (error) throw error;

            setCustomers((currentCustomers) =>
                currentCustomers.map((item) =>
                    item.user_id === customer.user_id
                        ? { ...item, account_status: data.account_status }
                        : item
                )
            );

            setSelectedCustomer((currentCustomer) =>
                currentCustomer?.user_id === customer.user_id
                    ? { ...currentCustomer, account_status: data.account_status }
                    : currentCustomer
            );

            setCustomerToUpdate(null);
        } catch (err) {
            setError(err.message || "Unable to update customer account status.");
        } finally {
            setUpdatingCustomerId(null);
        }
    };

    const loadCustomerMessageCounts = async (conversations) => {
        if (!conversations.length) return conversations;

        const conversationIds = conversations.map((item) => item.id);

        const { data, error } = await supabase
            .from("messages")
            .select("conversation_id")
            .in("conversation_id", conversationIds);

        if (error) throw error;

        const counts = {};

        (data || []).forEach((message) => {
            counts[message.conversation_id] =
                (counts[message.conversation_id] || 0) + 1;
        });

        return conversations.map((conversation) => ({
            ...conversation,
            messageCount: counts[conversation.id] || 0,
        }));
    };

    const handleCustomerDetails = async (customer) => {
        setSelectedCustomer(customer);
        setSelectedConversation(null);
        setMessages([]);
        setCustomerConversations([]);
        setDetailsLoading(true);
        setError("");

        try {
            const { data, error } = await supabase
                .from("conversations")
                .select("id, title, status, created_at, updated_at")
                .eq("user_id", customer.user_id)
                .order("updated_at", { ascending: false });

            if (error) throw error;

            const conversationsWithCounts =
                await loadCustomerMessageCounts(data || []);

            setCustomerConversations(conversationsWithCounts);
        } catch (err) {
            setError(err.message || "Unable to load customer details.");
        } finally {
            setDetailsLoading(false);
        }
    };

    const openConversationMessages = async (conversation) => {
        setSelectedConversation(conversation);
        setMessages([]);
        setMessagesLoading(true);
        setError("");

        try {
            const { data, error } = await supabase
                .from("messages")
                .select("id, role, content, created_at")
                .eq("conversation_id", conversation.id)
                .order("created_at", { ascending: true });

            if (error) throw error;

            setMessages(data || []);
        } catch (err) {
            setError(err.message || "Unable to load messages.");
        } finally {
            setMessagesLoading(false);
        }
    };

    const filteredCustomers = customers.filter((customer) => {
        const term = search.toLowerCase();

        return (
            (customer.email || "").toLowerCase().includes(term) ||
            customer.user_id.toLowerCase().includes(term)
        );
    });

    const formatDate = (date) => new Date(date).toLocaleString();

    const totalMessages = customerConversations.reduce(
        (total, conversation) => total + (conversation.messageCount || 0),
        0
    );

    const activeCustomers = customers.filter(
        (customer) => (customer.account_status || "active") === "active"
    ).length;

    const suspendedCustomers = customers.length - activeCustomers;

    const statusClass = (status) =>
        status === "active"
            ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
            : "border-red-400/20 bg-red-400/10 text-red-300";

    const closeCustomerDetails = () => {
        setSelectedCustomer(null);
        setSelectedConversation(null);
        setCustomerConversations([]);
        setMessages([]);
        setError("");
    };

    const renderAccountAction = (customer, fullWidth = false) => (
        <button
            onClick={() => handleToggleAccountStatus(customer)}
            disabled={updatingCustomerId === customer.user_id}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                fullWidth ? "w-full" : ""
            } ${
                (customer.account_status || "active") === "active"
                    ? "bg-red-500/10 text-red-300 hover:bg-red-500/20"
                    : "bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
            }`}
        >
            {(customer.account_status || "active") === "active" ? (
                <>
                    <Ban size={14} />
                    Suspend Account
                </>
            ) : (
                <>
                    <CheckCircle2 size={14} />
                    Activate Account
                </>
            )}
        </button>
    );

    return (
        <div className="mt-4 w-full min-w-0 space-y-4 overflow-x-hidden sm:mt-10 sm:space-y-6">

            {/* Heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-violet-400">
                        <Users size={14} />
                        User Management
                    </div>

                    <h2 className="text-xl font-bold text-white sm:text-2xl">
                        Customer Management
                    </h2>

                    <p className="mt-1 text-sm text-slate-400">
                        Manage registered customers and monitor their activity.
                    </p>
                </div>

                <button
                    onClick={() => withGlobalLoader(fetchCustomers)}
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-50 sm:w-auto"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh Customers
                </button>
            </div>

            {/* Error */}
            <AnimatePresence>
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="break-words rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300"
                    >
                        {error}
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
                {selectedCustomer ? (
                    /* Customer Details */
                    <motion.div
                        key="customer-details"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.25 }}
                        className="min-w-0 space-y-5"
                    >
                        {/* Profile Card */}
                        <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#11182c]/90 p-4 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
                            <button
                                onClick={closeCustomerDetails}
                                className="mb-5 flex items-center gap-2 text-sm font-semibold text-violet-300 transition hover:text-violet-200"
                            >
                                <ArrowLeft size={17} />
                                Back to Customers
                            </button>

                            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
                                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/15 text-violet-300">
                                    <Users size={28} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <h3 className="break-all text-lg font-bold text-white">
                                        {selectedCustomer.email || "Customer"}
                                    </h3>

                                    <p className="mt-1 break-all text-xs text-slate-500">
                                        Customer ID: {selectedCustomer.user_id}
                                    </p>

                                    <p className="mt-1 text-xs text-slate-500">
                                        Registered: {formatDate(selectedCustomer.created_at)}
                                    </p>

                                    <div className="mt-4 flex flex-wrap items-center gap-3">
                                        <span
                                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusClass(selectedCustomer.account_status || "active")}`}
                                        >
                                            {(selectedCustomer.account_status || "active").toUpperCase()}
                                        </span>

                                        {renderAccountAction(selectedCustomer)}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Customer Stats */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                            <motion.div
                                whileHover={{ y: -3 }}
                                className="rounded-2xl border border-white/[0.08] bg-[#11182c]/90 p-4 sm:p-5"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="rounded-xl bg-violet-500/15 p-3 text-violet-300">
                                        <MessageSquare size={20} />
                                    </div>
                                    <span className="text-sm text-slate-400">
                                        Total Conversations
                                    </span>
                                </div>
                                <p className="mt-4 text-3xl font-bold text-white">
                                    {customerConversations.length}
                                </p>
                            </motion.div>

                            <motion.div
                                whileHover={{ y: -3 }}
                                className="rounded-2xl border border-white/[0.08] bg-[#11182c]/90 p-4 sm:p-5"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="rounded-xl bg-cyan-500/15 p-3 text-cyan-300">
                                        <MessagesSquare size={20} />
                                    </div>
                                    <span className="text-sm text-slate-400">
                                        Total Messages
                                    </span>
                                </div>
                                <p className="mt-4 text-3xl font-bold text-white">
                                    {totalMessages}
                                </p>
                            </motion.div>
                        </div>

                        {/* Customer Conversations */}
                        <div className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11182c]/90 shadow-xl shadow-black/10">
                            <div className="border-b border-white/[0.08] p-4 sm:p-5">
                                <h3 className="font-semibold text-white">
                                    Customer Conversations
                                </h3>
                                <p className="mt-1 text-xs text-slate-500">
                                    Conversation history and message activity
                                </p>
                            </div>

                            {detailsLoading ? (
                                <div className="flex justify-center py-12">
                                    <RefreshCw className="animate-spin text-violet-400" />
                                </div>
                            ) : customerConversations.length === 0 ? (
                                <p className="p-8 text-center text-sm text-slate-500 sm:p-10">
                                    This customer has no conversations yet.
                                </p>
                            ) : (
                                <div className="divide-y divide-white/[0.06]">
                                    {customerConversations.map((conversation, index) => (
                                        <motion.div
                                            key={conversation.id}
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: Math.min(index * 0.04, 0.3) }}
                                            className="flex min-w-0 flex-col gap-3 p-4 transition hover:bg-violet-500/[0.04] sm:flex-row sm:items-center sm:gap-4 sm:p-5"
                                        >
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div className="shrink-0 rounded-xl border border-violet-400/15 bg-violet-500/10 p-3 text-violet-300">
                                                    <MessageSquare size={20} />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <h4 className="break-words text-sm font-semibold text-white">
                                                        {conversation.title || "New Conversation"}
                                                    </h4>
                                                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                                        <Clock3 size={12} />
                                                        Updated: {formatDate(conversation.updated_at)}
                                                    </p>
                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {conversation.messageCount || 0} messages
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex w-full items-center gap-2 sm:w-auto">
                                                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusClass(conversation.status)}`}>
                                                    {conversation.status}
                                                </span>

                                                <button
                                                    onClick={() =>
                                                        withGlobalLoader(() =>
                                                            openConversationMessages(conversation)
                                                        )
                                                    }
                                                    className="ml-auto flex items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/20 sm:ml-0 sm:text-sm"
                                                >
                                                    <Eye size={15} />
                                                    View Chat
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Conversation Messages */}
                        <AnimatePresence>
                            {selectedConversation && (
                                <motion.div
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11182c]/90 shadow-xl"
                                >
                                    <div className="flex flex-col gap-3 border-b border-white/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                                        <div className="min-w-0">
                                            <h3 className="break-words font-semibold text-white">
                                                {selectedConversation.title || "Conversation"}
                                            </h3>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Complete conversation history
                                            </p>
                                        </div>

                                        <span className={`w-fit rounded-full border px-3 py-1 text-xs font-semibold ${statusClass(selectedConversation.status)}`}>
                                            {selectedConversation.status}
                                        </span>
                                    </div>

                                    <div className="chat-scroll max-h-[550px] min-h-[250px] space-y-4 overflow-y-auto overflow-x-hidden bg-[#0b1020]/70 p-3 sm:space-y-5 sm:p-5">
                                        {messagesLoading ? (
                                            <div className="flex justify-center py-10">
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
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className={`flex min-w-0 items-start gap-2 sm:gap-3 ${
                                                        message.role === "user"
                                                            ? "justify-end"
                                                            : "justify-start"
                                                    }`}
                                                >
                                                    {message.role !== "user" && (
                                                        <div className="shrink-0 rounded-xl border border-blue-400/20 bg-blue-500/15 p-2 text-blue-300">
                                                            {message.role === "assistant" ? (
                                                                <Bot size={17} />
                                                            ) : (
                                                                <ShieldCheck size={17} />
                                                            )}
                                                        </div>
                                                    )}

                                                    <div className={`min-w-0 max-w-[88%] break-words rounded-2xl px-3 py-3 sm:max-w-[75%] sm:px-4 ${
                                                        message.role === "user"
                                                            ? "rounded-tr-sm bg-gradient-to-br from-violet-600 to-indigo-600 text-white"
                                                            : "rounded-tl-sm border border-white/[0.08] bg-[#172138] text-slate-200"
                                                    }`}>
                                                        <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                                            {message.content}
                                                        </p>
                                                        <p className={`mt-2 text-[10px] ${
                                                            message.role === "user"
                                                                ? "text-violet-200"
                                                                : "text-slate-500"
                                                        }`}>
                                                            {formatDate(message.created_at)}
                                                        </p>
                                                    </div>

                                                    {message.role === "user" && (
                                                        <div className="shrink-0 rounded-xl border border-white/10 bg-white/[0.06] p-2 text-slate-400">
                                                            <UserRound size={17} />
                                                        </div>
                                                    )}
                                                </motion.div>
                                            ))
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                ) : (
                    /* Customer List */
                    <motion.div
                        key="customer-list"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11182c]/90 shadow-2xl shadow-black/10 backdrop-blur-xl"
                    >
                        {/* List Header */}
                        <div className="flex flex-col gap-4 border-b border-white/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl border border-violet-400/20 bg-violet-500/10 p-3 text-violet-300">
                                    <Users size={22} />
                                </div>
                                <div>
                                    <p className="font-semibold text-white">
                                        Registered Customers
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {customers.length} total customers
                                    </p>
                                </div>
                            </div>

                            <div className="relative w-full sm:max-w-xs">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                                />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search email or customer ID..."
                                    className="w-full rounded-xl border border-white/10 bg-[#0b1020] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/10"
                                />
                            </div>
                        </div>

                        {/* Customer Summary */}
                        <div className="grid grid-cols-3 gap-2 border-b border-white/[0.06] p-3 sm:gap-3 sm:p-4">
                            <div className="rounded-xl bg-white/[0.03] p-3">
                                <p className="text-[11px] text-slate-500 sm:text-xs">
                                    Total
                                </p>
                                <p className="mt-1 text-xl font-bold text-white sm:text-2xl">
                                    {customers.length}
                                </p>
                            </div>

                            <div className="rounded-xl bg-emerald-500/[0.05] p-3">
                                <p className="text-[11px] text-emerald-300/70 sm:text-xs">
                                    Active
                                </p>
                                <p className="mt-1 text-xl font-bold text-emerald-300 sm:text-2xl">
                                    {activeCustomers}
                                </p>
                            </div>

                            <div className="rounded-xl bg-red-500/[0.05] p-3">
                                <p className="text-[11px] text-red-300/70 sm:text-xs">
                                    Suspended
                                </p>
                                <p className="mt-1 text-xl font-bold text-red-300 sm:text-2xl">
                                    {suspendedCustomers}
                                </p>
                            </div>
                        </div>

                        {loading ? (
                            <div className="flex justify-center py-12">
                                <RefreshCw className="animate-spin text-violet-400" />
                            </div>
                        ) : filteredCustomers.length === 0 ? (
                            <div className="flex flex-col items-center py-14 text-center">
                                <div className="mb-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-slate-500">
                                    <Users size={25} />
                                </div>
                                <p className="text-sm font-medium text-slate-300">
                                    No customers found
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Try another search or refresh the list.
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Mobile Customer Cards */}
                                <div className="divide-y divide-white/[0.06] sm:hidden">
                                    {filteredCustomers.map((customer, index) => (
                                        <motion.div
                                            key={customer.user_id}
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: Math.min(index * 0.025, 0.25) }}
                                            className="min-w-0 space-y-3 p-4"
                                        >
                                            <div className="flex min-w-0 items-start gap-3">
                                                <div className="shrink-0 rounded-full border border-violet-400/20 bg-violet-500/10 p-2.5 text-violet-300">
                                                    <Users size={18} />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="break-all text-sm font-semibold text-white">
                                                        {customer.email || "No email"}
                                                    </p>
                                                    <p className="mt-1 break-all text-[11px] text-slate-500">
                                                        ID: {customer.user_id.slice(0, 8)}...
                                                    </p>
                                                </div>

                                                <span className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-semibold ${statusClass(customer.account_status || "active")}`}>
                                                    {(customer.account_status || "active").toUpperCase()}
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3 rounded-xl bg-white/[0.03] p-3">
                                                <div>
                                                    <p className="text-[10px] text-slate-500">
                                                        Registration Date
                                                    </p>
                                                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
                                                        <CalendarDays size={13} className="shrink-0 text-slate-500" />
                                                        {new Date(customer.created_at).toLocaleDateString()}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-[10px] text-slate-500">
                                                        Conversations
                                                    </p>
                                                    <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                                                        <MessageSquare size={13} className="text-violet-400" />
                                                        {customer.totalConversations}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2">
                                                {renderAccountAction(customer, true)}

                                                <button
                                                    onClick={() =>
                                                        withGlobalLoader(() =>
                                                            handleCustomerDetails(customer)
                                                        )
                                                    }
                                                    className="flex items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-3 py-2.5 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/20"
                                                >
                                                    <Eye size={15} />
                                                    Details
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>

                                {/* Desktop Customer Table */}
                                <div className="hidden overflow-x-auto sm:block">
                                    <table className="w-full min-w-[850px] text-left">
                                        <thead className="bg-white/[0.025] text-xs uppercase tracking-wider text-slate-500">
                                            <tr>
                                                <th className="px-5 py-4 font-semibold">Customer</th>
                                                <th className="px-5 py-4 font-semibold">Registration Date</th>
                                                <th className="px-5 py-4 font-semibold">Conversations</th>
                                                <th className="px-5 py-4 font-semibold">Customer ID</th>
                                                <th className="px-5 py-4 font-semibold">Account Status</th>
                                                <th className="px-5 py-4 font-semibold">Actions</th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-white/[0.06]">
                                            {filteredCustomers.map((customer, index) => (
                                                <motion.tr
                                                    key={customer.user_id}
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    transition={{ delay: Math.min(index * 0.03, 0.3) }}
                                                    className="transition-colors hover:bg-violet-500/[0.04]"
                                                >
                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="rounded-full border border-violet-400/20 bg-violet-500/10 p-2 text-violet-300">
                                                                <Users size={17} />
                                                            </div>
                                                            <span className="text-sm font-medium text-slate-200">
                                                                {customer.email || "No email"}
                                                            </span>
                                                        </div>
                                                    </td>

                                                    <td className="px-5 py-4 text-sm text-slate-400">
                                                        <div className="flex items-center gap-2">
                                                            <CalendarDays size={15} className="text-slate-500" />
                                                            {formatDate(customer.created_at)}
                                                        </div>
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                                                            <MessageSquare size={15} className="text-violet-400" />
                                                            {customer.totalConversations}
                                                        </div>
                                                    </td>

                                                    <td className="px-5 py-4 text-xs text-slate-500">
                                                        {customer.user_id.slice(0, 8)}...
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusClass(customer.account_status || "active")}`}>
                                                            {(customer.account_status || "active").toUpperCase()}
                                                        </span>
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                onClick={() => handleToggleAccountStatus(customer)}
                                                                disabled={updatingCustomerId === customer.user_id}
                                                                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                                                                    (customer.account_status || "active") === "active"
                                                                        ? "bg-red-500/10 text-red-300 hover:bg-red-500/20"
                                                                        : "bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                                                                }`}
                                                            >
                                                                {(customer.account_status || "active") === "active" ? (
                                                                    <>
                                                                        <Ban size={14} />
                                                                        Suspend
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <CheckCircle2 size={14} />
                                                                        Activate
                                                                    </>
                                                                )}
                                                            </button>

                                                            <button
                                                                onClick={() =>
                                                                    withGlobalLoader(() =>
                                                                        handleCustomerDetails(customer)
                                                                    )
                                                                }
                                                                className="flex items-center gap-2 rounded-lg border border-violet-400/20 px-3 py-2 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/10"
                                                            >
                                                                <Eye size={14} />
                                                                Details
                                                            </button>
                                                        </div>
                                                    </td>
                                                </motion.tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Suspend / Activate Confirmation Modal */}
            <AnimatePresence>
                {customerToUpdate && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-4"
                        onClick={() => setCustomerToUpdate(null)}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            transition={{ duration: 0.2 }}
                            onClick={(event) => event.stopPropagation()}
                            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#11182c] p-4 shadow-2xl shadow-black/50 sm:p-6"
                        >
                            <div className="mb-5 flex items-center gap-4">
                                <div className={`shrink-0 rounded-xl p-3 ${
                                    (customerToUpdate.account_status || "active") === "active"
                                        ? "bg-red-500/10 text-red-400"
                                        : "bg-emerald-500/10 text-emerald-400"
                                }`}>
                                    {(customerToUpdate.account_status || "active") === "active"
                                        ? <Ban size={24} />
                                        : <CheckCircle2 size={24} />
                                    }
                                </div>

                                <div className="min-w-0">
                                    <h3 className="text-lg font-bold text-white">
                                        {(customerToUpdate.account_status || "active") === "active"
                                            ? "Suspend Customer?"
                                            : "Activate Customer?"
                                        }
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        SASH Account Management
                                    </p>
                                </div>
                            </div>

                            <p className="mb-3 text-sm leading-6 text-slate-300">
                                Are you sure you want to{" "}
                                <span className="font-semibold text-white">
                                    {(customerToUpdate.account_status || "active") === "active"
                                        ? "suspend"
                                        : "activate"
                                    }
                                </span>{" "}
                                this customer account?
                            </p>

                            <p className="mb-6 break-all rounded-lg border border-white/[0.06] bg-white/[0.03] p-3 text-xs text-slate-400">
                                {customerToUpdate.email || "Customer"}
                            </p>

                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
                                <button
                                    onClick={() => setCustomerToUpdate(null)}
                                    disabled={updatingCustomerId !== null}
                                    className="w-full rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50 sm:w-auto"
                                >
                                    Cancel
                                </button>

                                <button
                                    onClick={() =>
                                        withGlobalLoader(confirmAccountStatusChange)
                                    }
                                    disabled={updatingCustomerId !== null}
                                    className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 sm:w-auto ${
                                        (customerToUpdate.account_status || "active") === "active"
                                            ? "bg-red-600 hover:bg-red-500"
                                            : "bg-emerald-600 hover:bg-emerald-500"
                                    }`}
                                >
                                    {updatingCustomerId !== null ? (
                                        <>
                                            <RefreshCw size={15} className="animate-spin" />
                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            {(customerToUpdate.account_status || "active") === "active"
                                                ? "Yes, Suspend"
                                                : "Yes, Activate"
                                            }
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default CustomerManagement;
