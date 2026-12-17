import { useGlobalLoader } from "./components/GlobalLoader";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
const Auth = lazy(() => import("./components/Auth"));
const AdminDashboard = lazy(() => import("./components/AdminDashboard"));
import { supabase } from "./lib/supabaseClient";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Bot,
  Check,
  Headphones,
  History,
  MessageCircle,
  MessageSquare,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Truck,
  UserRound,
  Wifi,
  WifiOff,
} from "lucide-react";

const WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL;

const initialMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi there! 👋 Welcome to SASH. I'm your virtual support assistant. How can I help you today?",
  time: new Date(),
};

function App() {
  const { withGlobalLoader } = useGlobalLoader();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [role, setRole] = useState("customer");
  const [roleLoading, setRoleLoading] = useState(true);
  const [dbConversationId, setDbConversationId] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [conversationError, setConversationError] = useState("");
  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [connectionState, setConnectionState] = useState(
    WEBHOOK_URL ? "configured" : "missing"
  );

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const [authNotice, setAuthNotice] = useState("");

  // Restore the Supabase session and listen for login/logout changes.

  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        setAuthNotice(error.message);
        setAuthLoading(false);
        return;
      }

      const currentUser = data.session?.user;

      if (!currentUser) {
        setUser(null);
        setAuthLoading(false);
        return;
      }

      // Verify account status before restoring the session.
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("account_status")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (!mounted) return;

      if (profileError || !profile || profile.account_status !== "active") {
        const message =
          profileError || !profile
            ? "Unable to verify your account. Please contact support@novastore.com."
            : "Your account has been suspended. Please contact support@novastore.com.";

        setAuthNotice(message);
        await supabase.auth.signOut();

        if (mounted) {
          setUser(null);
          setAuthLoading(false);
        }

        return;
      }

      setUser(currentUser);
      setAuthLoading(false);
    };

    withGlobalLoader(restoreSession);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!mounted) return;

      // Auth.jsx handles SIGNED_IN after verifying account status.
      // Here we only handle logout.
      if (event === "SIGNED_OUT") {
        setUser(null);
        setRole("customer");
        setDbConversationId(null);
        setConversationId(null);
        setConversations([]);
        setMessages([initialMessage]);
        setConversationError("");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);


  // Fetch the authenticated user's role before choosing the dashboard.
  useEffect(() => {
    if (!user) {
      setRole("customer");
      setRoleLoading(false);
      return;
    }

    let cancelled = false;

    const loadUserRole = async () => {
      setRoleLoading(true);

      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        setConversationError(`Unable to verify account role: ${error.message}`);
        setRole("customer");
      } else {
        setRole(data?.role ?? "customer");
      }

      setRoleLoading(false);
    };

    withGlobalLoader(loadUserRole);

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Load this user's conversations and restore the most recently updated one.
  useEffect(() => {
    if (!user) {
      setDbConversationId(null);
      setConversationId(null);
      setConversations([]);
      setMessages([initialMessage]);
      return;
    }

    let cancelled = false;

    const loadConversationHistory = async () => {
      setHistoryLoading(true);
      setConversationError("");

      const { data: conversationRows, error: listError } = await supabase
        .from("conversations")
        .select("id, title, status, handoff_status, created_at, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });

      if (cancelled) return;

      if (listError) {
        setConversationError(`Could not load conversations: ${listError.message}`);
        setHistoryLoading(false);
        return;
      }

      const rows = conversationRows || [];
      setConversations(rows);

      if (rows.length > 0) {
        const latest = rows[0];
        const { data: savedMessages, error: messagesError } = await supabase
          .from("messages")
          .select("id, role, content, created_at")
          .eq("conversation_id", latest.id)
          .order("created_at", { ascending: true });

        if (cancelled) return;

        if (messagesError) {
          setConversationError(`Could not load chat messages: ${messagesError.message}`);
          setHistoryLoading(false);
          return;
        }

        setDbConversationId(latest.id);
        setConversationId(latest.id);
        setMessages(
          savedMessages?.length
            ? savedMessages.map((message) => ({
              id: message.id,
              role: message.role,
              content: message.content,
              time: new Date(message.created_at),
            }))
            : [{ ...initialMessage, time: new Date(latest.created_at) }]
        );
      } else {
        const { data: newConversation, error: createError } = await supabase
          .from("conversations")
          .insert({ user_id: user.id, title: "New Conversation" })
          .select("id, title, status, handoff_status, created_at, updated_at")
          .single();

        if (cancelled) return;

        if (createError) {
          setConversationError(`Could not create a conversation: ${createError.message}`);
        } else {
          setConversations([newConversation]);
          setDbConversationId(newConversation.id);
          setConversationId(newConversation.id);
          setMessages([{ ...initialMessage, time: new Date() }]);
        }
      }

      setHistoryLoading(false);
    };

    withGlobalLoader(loadConversationHistory);

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const openConversation = async (selectedConversation) => {
    if (!selectedConversation?.id || selectedConversation.id === dbConversationId) return;

    setHistoryLoading(true);
    setConversationError("");
    setError("");
    setInput("");

    const { data, error: loadError } = await supabase
      .from("messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", selectedConversation.id)
      .order("created_at", { ascending: true });

    if (loadError) {
      setConversationError(`Could not open this conversation: ${loadError.message}`);
      setHistoryLoading(false);
      return;
    }

    setDbConversationId(selectedConversation.id);
    // Use the database conversation UUID as the n8n memory session key.
    setConversationId(selectedConversation.id);
    setMessages(
      data?.length
        ? data.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          time: new Date(message.created_at),
        }))
        : [{ ...initialMessage, time: new Date(selectedConversation.created_at) }]
    );
    setHistoryLoading(false);
  };


  useEffect(() => {
    if (!dbConversationId || role !== "customer") return;

    const channel = supabase
      .channel(`customer-messages-${dbConversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${dbConversationId}`,
        },
        (payload) => {
          const newMessage = payload.new;

          // Only listen for admin replies.
          if (newMessage.role !== "admin") return;

          setMessages((previous) => {
            const alreadyExists = previous.some(
              (message) => message.id === newMessage.id
            );

            if (alreadyExists) return previous;

            return [
              ...previous,
              {
                id: newMessage.id,
                role: newMessage.role,
                content: newMessage.content,
                time: new Date(newMessage.created_at),
              },
            ];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [dbConversationId, role]);

  useEffect(() => {
    if (!dbConversationId || role !== "customer") return;

    const channel = supabase
      .channel(`customer-handoff-${dbConversationId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "conversations",
          filter: `id=eq.${dbConversationId}`,
        },
        (payload) => {
          const updatedConversation = payload.new;

          setConversations((previous) =>
            previous.map((item) =>
              item.id === updatedConversation.id
                ? { ...item, ...updatedConversation }
                : item
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [dbConversationId, role]);

  const startNewChat = async () => {
    if (!user || isSending) return;

    setHistoryLoading(true);
    setError("");
    setConversationError("");

    const { data, error: createError } = await supabase
      .from("conversations")
      .insert({ user_id: user.id, title: "New Conversation" })
      .select("id, title, status, handoff_status, created_at, updated_at")
      .single();

    if (createError) {
      setConversationError(`Could not create a new conversation: ${createError.message}`);
      setHistoryLoading(false);
      return;
    }

    setConversations((current) => [data, ...current]);
    setDbConversationId(data.id);
    setConversationId(data.id);
    setMessages([{ ...initialMessage, id: `welcome-${data.id}`, time: new Date() }]);
    setInput("");
    setHistoryLoading(false);
  };

  const requestHumanSupport = async () => {
    if (!dbConversationId) return;

    setError("");
    setConversationError("");

    const { error: updateError } = await supabase
      .from("conversations")
      .update({
        handoff_status: "pending",
        updated_at: new Date().toISOString(),
      })
      .eq("id", dbConversationId);

    if (updateError) {
      setConversationError(
        `Could not request human support: ${updateError.message}`
      );
      return;
    }

    setConversations((current) =>
      current.map((item) =>
        item.id === dbConversationId
          ? { ...item, handoff_status: "pending" }
          : item
      )
    );
  };

  const sendMessageRequest = async (messageText = input) => {
    const trimmed = messageText.trim();
    if (!trimmed || isSending) return;

    if (!WEBHOOK_URL) {
      setError("Webhook URL missing. Add VITE_N8N_WEBHOOK_URL in your .env file and restart the app.");
      return;
    }

    if (!user || !dbConversationId || !conversationId) {
      setError("Your chat is still loading. Please try again in a moment.");
      return;
    }

    const activeConversationId = dbConversationId;
    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      time: new Date(),
    };

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setError("");
    setIsSending(true);

    try {
      const { error: userMessageError } = await supabase.from("messages").insert({
        conversation_id: activeConversationId,
        role: "user",
        content: trimmed,
      });

      if (userMessageError) throw userMessageError;

      // Give a new conversation a useful title based on its first message.
      const activeConversation = conversations.find((item) => item.id === activeConversationId);
      if (activeConversation?.title === "New Conversation") {
        const nextTitle = trimmed.length > 42 ? `${trimmed.slice(0, 42)}…` : trimmed;
        const { error: titleError } = await supabase
          .from("conversations")
          .update({ title: nextTitle, updated_at: new Date().toISOString() })
          .eq("id", activeConversationId);
        if (titleError) throw titleError;
        setConversations((current) =>
          current.map((item) => item.id === activeConversationId ? { ...item, title: nextTitle } : item)
        );
      } else {
        await supabase
          .from("conversations")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", activeConversationId);
      }

      const response = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, message: trimmed }),
      });

      if (!response.ok) {
        throw new Error(`Request failed (${response.status}). Check your n8n webhook and workflow.`);
      }

      const data = await response.json();
      if (!data?.reply || typeof data.reply !== "string") {
        throw new Error("The webhook response did not include a valid 'reply' message.");
      }

      const { error: assistantMessageError } = await supabase.from("messages").insert({
        conversation_id: activeConversationId,
        role: "assistant",
        content: data.reply,
      });

      if (assistantMessageError) throw assistantMessageError;

      await supabase
        .from("conversations")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", activeConversationId);

      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "assistant", content: data.reply, time: new Date() },
      ]);
      setConversations((current) => {
        const updated = current.map((item) =>
          item.id === activeConversationId
            ? { ...item, updated_at: new Date().toISOString() }
            : item
        );
        return updated.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
      });
      setConnectionState("connected");
    } catch (err) {
      setConnectionState("error");
      const isNetworkError = err instanceof TypeError;
      setError(
        isNetworkError
          ? "Couldn't reach the n8n webhook. Check the n8n Executions tab and the Webhook node's Allowed Origins/CORS setting."
          : err.message || "Couldn't reach SASH support. Please check your connection and try again."
      );
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const sendMessage = async (messageText = input) => {
    return withGlobalLoader(() => sendMessageRequest(messageText));
  };

  const handleLogout = async () => {
    await withGlobalLoader(async () => {
      const { error: logoutError } = await supabase.auth.signOut();

      if (logoutError) {
        setConversationError(logoutError.message);
      }
    });
  };

  const activeConversation = conversations.find(
    (item) => item.id === dbConversationId
  );

  const handoffStatus = activeConversation?.handoff_status || "none";

  const suggestions = [
    { label: "Shipping information", icon: Truck, prompt: "What are your shipping options and delivery times?" },
    { label: "Return a product", icon: RotateCcw, prompt: "What is your return policy?" },
    { label: "Track my order", icon: Package, prompt: "I want to check my order status." },
  ];

  const formatTime = (date) =>
    new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(date);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb] text-sm text-slate-500">
        Loading your SASH account...
      </div>
    );
  }

  if (!user) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#080b18] text-sm text-slate-400">
            Loading SASH...
          </div>
        }
      >
        <Auth
          onLogin={(loggedInUser) => {
            setAuthNotice("");
            setUser(loggedInUser);
          }}
          initialError={authNotice}
        />
      </Suspense>
    );
  }

  if (roleLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb] text-sm text-slate-500">
        Verifying your account permissions...
      </div>
    );
  }

  if (role === "admin") {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#080b18] text-sm text-slate-400">
            Loading Admin Dashboard...
          </div>
        }
      >
        <AdminDashboard user={user} onLogout={handleLogout} />
      </Suspense>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.7 }}
      className="relative min-h-screen overflow-hidden bg-[#080b18] text-slate-100"
    >
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 animate-ambient rounded-full bg-purple-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 top-1/3 h-96 w-96 animate-ambient rounded-full bg-blue-600/20 blur-[120px]" />
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg shadow-slate-900/15">
              <Package size={22} />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">SASH</p>
              <p className="text-xs text-slate-500">Customer care center</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Support assistant
            </div>
            <button type="button" onClick={handleLogout} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-5 px-4 py-6 sm:px-6 xl:grid-cols-[260px_minmax(0,1fr)_290px] lg:px-8 lg:py-10">
        <aside className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
            <div className="flex items-center gap-2">
              <History size={17} className="text-indigo-600" />
              <h2 className="text-sm font-semibold">Chat history</h2>
            </div>
            <button type="button" onClick={() => withGlobalLoader(startNewChat)} disabled={historyLoading || isSending} className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50">
              <Plus size={14} /> New
            </button>
          </div>
          <div className="max-h-[260px] space-y-1 overflow-y-auto p-2 xl:max-h-[calc(100vh-260px)]">
            {historyLoading && conversations.length === 0 ? (
              <p className="px-3 py-4 text-xs text-slate-400">Loading conversations...</p>
            ) : conversations.length === 0 ? (
              <p className="px-3 py-4 text-xs text-slate-400">No conversations yet.</p>
            ) : (
              conversations.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => withGlobalLoader(() => openConversation(item))}
                  disabled={historyLoading || isSending}
                  className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-3 text-left transition disabled:opacity-50 ${item.id === dbConversationId ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-50"}`}
                >
                  <MessageSquare size={15} className="mt-0.5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold">{item.title || "New Conversation"}</span>
                    <span className="mt-1 block text-[10px] text-slate-400">{new Date(item.updated_at || item.created_at).toLocaleDateString()}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>

        <motion.section
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
                <Bot size={25} />
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
              </div>
              <div>
                <h1 className="font-semibold">SASH Assistant</h1>
                <p className="text-xs text-slate-500">Here to help with your questions</p>
              </div>
            </div>
          </div>

          <div className="chat-scroll h-[58vh] min-h-[420px] space-y-5 overflow-y-auto bg-[#fbfcff] px-4 py-6 sm:px-7">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700">
                <ShieldCheck size={13} /> SASH virtual support
              </span>
            </div>

            {historyLoading ? (
              <p className="py-8 text-center text-xs text-slate-400">Loading chat...</p>
            ) : messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className={`flex items-end gap-2.5 ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {(message.role === "assistant" || message.role === "admin") && (
                  <div className="mb-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">{message.role === "admin" ? (
                    <UserRound size={17} />
                  ) : (
                    <Bot size={17} />
                  )}</div>
                )}
                <div className={`flex max-w-[85%] flex-col sm:max-w-[75%] ${message.role === "user" ? "items-end" : "items-start"}`}>
                  <div
                    className={`whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === "user"
                      ? "rounded-br-md bg-slate-900 text-white"
                      : message.role === "admin"
                        ? "rounded-bl-md bg-indigo-600 text-white"
                        : "rounded-bl-md border border-slate-200 bg-white text-slate-700 shadow-sm"
                      }`}
                  >
                    {message.content}
                  </div>
                  <span className="mt-1.5 px-1 text-[10px] text-slate-400">
                    {formatTime(message.time)}
                    {message.role === "user" && <Check className="ml-1 inline" size={11} />}
                  </span>
                </div>
                {message.role === "user" && (
                  <div className="mb-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-600"><UserRound size={16} /></div>
                )}
              </motion.div>
            ))}

            {isSending && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="flex items-end gap-2.5"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700"><Bot size={17} /></div>
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-4 shadow-sm">
                  <span className="typing-dot" /><span className="typing-dot animation-delay-150" /><span className="typing-dot animation-delay-300" />
                </div>
              </motion.div>
            )}
            <div ref={bottomRef} />
          </div>

          {(conversationError || error) && (
            <div className="mx-4 mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-700 sm:mx-7">{conversationError || error}</div>
          )}

          <div className="border-t border-slate-100 bg-white p-4 sm:px-7 sm:py-5">
            <form onSubmit={(event) => { event.preventDefault(); sendMessage(); }} className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-50">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }}
                placeholder="Write your message..."
                className="max-h-32 min-h-[42px] flex-1 resize-y bg-transparent px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                aria-label="Message"
              />
              <button type="submit" disabled={!input.trim() || isSending || historyLoading || !dbConversationId} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300" aria-label="Send message">
                <ArrowUp size={20} />
              </button>
            </form>
            <div className="mt-3 flex items-center justify-between px-1 text-[10px] text-slate-400">
              <span>Press Enter to send · Shift + Enter for a new line</span>
              <span className="hidden sm:inline">Powered by SASH AI Support</span>
            </div>
          </div>
        </motion.section>

        <aside className="space-y-5">
          <div className="rounded-3xl bg-slate-900 p-6 text-white shadow-soft">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-indigo-200"><Headphones size={22} /></div>
            <h2 className="text-lg font-semibold">How can we help?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">Ask us about products, shipping, returns, refunds, or general support.</p>
            <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-slate-300"><Sparkles size={14} className="text-indigo-300" /> AI-powered customer assistance</div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold">Quick questions</h3>
            <p className="mt-1 text-xs text-slate-500">Choose a topic to get started.</p>
            <div className="mt-4 space-y-2">
              {suggestions.map(({ label, icon: Icon, prompt }) => (
                <button key={label} type="button" disabled={isSending || historyLoading} onClick={() => sendMessage(prompt)} className="flex w-full items-center gap-3 rounded-xl border border-slate-100 px-3 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-indigo-100 hover:bg-indigo-50 disabled:opacity-50">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><Icon size={16} /></span>{label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Headphones size={19} className="text-indigo-600" />
              <h3 className="font-semibold">Need a person?</h3>
            </div>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Our support team is available Monday to Saturday, 9 AM to 6 PM.
            </p>

            {handoffStatus === "pending" ? (
              <div className="mt-4 rounded-xl bg-amber-50 px-3 py-3 text-sm font-medium text-amber-700">
                Human support requested. Our team will assist you soon.
              </div>
            ) : handoffStatus === "resolved" ? (
              <div className="mt-4 rounded-xl bg-emerald-50 px-3 py-3 text-sm font-medium text-emerald-700">
                Your human support request has been resolved.
              </div>
            ) : (
              <button
                type="button"
                onClick={() => withGlobalLoader(requestHumanSupport)}
                disabled={!dbConversationId || historyLoading}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Headphones size={17} />
                Request Human Support
              </button>
            )}

            <a
              href="mailto:support@novastore.com"
              className="mt-3 inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              support@novastore.com
            </a>
          </div>

          <div className="flex items-center gap-2 px-2 text-[11px] text-slate-400">
            {connectionState === "connected" ? (
              <><Wifi size={13} className="text-emerald-500" /> Connected to support</>
            ) : connectionState === "error" ? (
              <><WifiOff size={13} className="text-rose-500" /> Connection issue</>
            ) : (
              <><MessageCircle size={13} /> {connectionState === "missing" ? "Webhook setup required" : "Ready to connect"}</>
            )}
          </div>
        </aside>
      </main>

      <footer className="pb-6 text-center text-[11px] text-slate-400">© {new Date().getFullYear()} SASH. All rights reserved.</footer>
    </motion.div>
  );
}

export default App;
