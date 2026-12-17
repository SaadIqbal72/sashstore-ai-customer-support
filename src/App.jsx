
import { useGlobalLoader } from "./components/GlobalLoader";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
const Auth = lazy(() => import("./components/Auth"));
const AdminDashboard = lazy(() => import("./components/AdminDashboard"));
import { supabase } from "./lib/supabaseClient";
import { AnimatePresence, motion } from "framer-motion";
import { Routes, Route, Navigate } from "react-router-dom";

import CustomerLayout from "./components/customer/CustomerLayout";

import Overview from "./pages/customer/Overview";
import Assistant from "./pages/customer/Assistant";
import Conversations from "./pages/customer/Conversations";
import HumanSupport from "./pages/customer/HumanSupport";
import Profile from "./pages/customer/Profile";

import AdminLayout from "./components/admin/AdminLayout";

import AdminOverview from "./components/admin/AdminOverview";
import AdminConversations from "./components/admin/AdminConversations";
import AdminCustomers from "./components/admin/AdminCustomers";
import AdminSupport from "./components/admin/AdminSupport";
import AdminSettings from "./components/admin/AdminSettings";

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
        setConversationError(
          `Could not load conversations: ${listError.message}`
        );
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
          setConversationError(
            `Could not load chat messages: ${messagesError.message}`
          );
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
          setConversationError(
            `Could not create a conversation: ${createError.message}`
          );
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
    if (
      !selectedConversation?.id ||
      selectedConversation.id === dbConversationId
    )
      return;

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
      setConversationError(
        `Could not open this conversation: ${loadError.message}`
      );
      setHistoryLoading(false);
      return;
    }

    setDbConversationId(selectedConversation.id);
    setConversationId(selectedConversation.id);

    setMessages(
      data?.length
        ? data.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          time: new Date(message.created_at),
        }))
        : [
          {
            ...initialMessage,
            time: new Date(selectedConversation.created_at),
          },
        ]
    );

    setHistoryLoading(false);
  };

  // Listen for admin replies in real time.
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

  // Listen for human handoff status changes in real time.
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
      setConversationError(
        `Could not create a new conversation: ${createError.message}`
      );
      setHistoryLoading(false);
      return;
    }

    setConversations((current) => [data, ...current]);
    setDbConversationId(data.id);
    setConversationId(data.id);
    setMessages([
      { ...initialMessage, id: `welcome-${data.id}`, time: new Date() },
    ]);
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
      setError(
        "Webhook URL missing. Add VITE_N8N_WEBHOOK_URL in your .env file and restart the app."
      );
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
      const { error: userMessageError } = await supabase
        .from("messages")
        .insert({
          conversation_id: activeConversationId,
          role: "user",
          content: trimmed,
        });

      if (userMessageError) throw userMessageError;

      // Give a new conversation a useful title based on its first message.
      const activeConversation = conversations.find(
        (item) => item.id === activeConversationId
      );

      if (activeConversation?.title === "New Conversation") {
        const nextTitle =
          trimmed.length > 42 ? `${trimmed.slice(0, 42)}…` : trimmed;

        const { error: titleError } = await supabase
          .from("conversations")
          .update({
            title: nextTitle,
            updated_at: new Date().toISOString(),
          })
          .eq("id", activeConversationId);

        if (titleError) throw titleError;

        setConversations((current) =>
          current.map((item) =>
            item.id === activeConversationId
              ? { ...item, title: nextTitle }
              : item
          )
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
        throw new Error(
          `Request failed (${response.status}). Check your n8n webhook and workflow.`
        );
      }

      const data = await response.json();

      if (!data?.reply || typeof data.reply !== "string") {
        throw new Error(
          "The webhook response did not include a valid 'reply' message."
        );
      }

      const { error: assistantMessageError } = await supabase
        .from("messages")
        .insert({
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
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.reply,
          time: new Date(),
        },
      ]);

      setConversations((current) => {
        const updated = current.map((item) =>
          item.id === activeConversationId
            ? { ...item, updated_at: new Date().toISOString() }
            : item
        );

        return updated.sort(
          (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
        );
      });

      setConnectionState("connected");
    } catch (err) {
      setConnectionState("error");

      const isNetworkError = err instanceof TypeError;

      setError(
        isNetworkError
          ? "Couldn't reach the n8n webhook. Check the n8n Executions tab and the Webhook node's Allowed Origins/CORS setting."
          : err.message ||
          "Couldn't reach SASH support. Please check your connection and try again."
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
    {
      label: "Shipping information",
      icon: Truck,
      prompt: "What are your shipping options and delivery times?",
    },
    {
      label: "Return a product",
      icon: RotateCcw,
      prompt: "What is your return policy?",
    },
    {
      label: "Track my order",
      icon: Package,
      prompt: "I want to check my order status.",
    },
  ];

  const formatTime = (date) =>
    new Intl.DateTimeFormat("en", {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080b18] text-sm text-slate-400">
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
      <div className="flex min-h-screen items-center justify-center bg-[#080b18] text-sm text-slate-400">
        Verifying your account permissions...
      </div>
    );
  }

  if (role === "admin") {
    return (
      <Routes>
        <Route
          path="/admin"
          element={<AdminLayout onLogout={handleLogout} />}
        >
          <Route
            index
            element={<Navigate to="overview" replace />}
          />

          <Route
            path="overview"
            element={<AdminOverview user={user} />}
          />

          <Route
            path="conversations"
            element={<AdminConversations />}
          />

          <Route
            path="customers"
            element={<AdminCustomers />}
          />

          <Route
            path="support"
            element={<AdminSupport />}
          />

          <Route
            path="settings"
            element={<AdminSettings user={user} />}
          />
        </Route>

        <Route
          path="*"
          element={<Navigate to="/admin/overview" replace />}
        />
      </Routes>
    );
  }


  const customerContext = {
    user,
    conversations,
    handoffStatus,
    messages,
    input,
    setInput,
    sendMessage,
    isSending,
    historyLoading,
    error,
    conversationError,
    dbConversationId,
    bottomRef,
    inputRef,
    connectionState,
    openConversation,
    startNewChat,
    withGlobalLoader,
    requestHumanSupport: () => withGlobalLoader(requestHumanSupport),
  };

  return (
    <Routes>
      <Route
        path="/customer"
        element={
          <CustomerLayout
            onLogout={handleLogout}
            customerContext={customerContext}
          />
        }
      >
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<Overview />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="conversations" element={<Conversations />} />
        <Route path="support" element={<HumanSupport />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route
        path="*"
        element={<Navigate to="/customer/overview" replace />}
      />
    </Routes>
  );
}


export default App;
