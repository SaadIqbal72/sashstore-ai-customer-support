
import { motion } from "framer-motion";
import {
  Bot,
  MessageCircle,
  MessagesSquare,
  Headphones,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Clock3,
} from "lucide-react";
import { useNavigate, useOutletContext } from "react-router-dom";

export default function Overview() {
  const navigate = useNavigate();
  const { user, conversations, handoffStatus } = useOutletContext();

  const cards = [
    {
      label: "Total Conversations",
      value: conversations?.length || 0,
      icon: MessagesSquare,
      color: "violet",
    },
    {
      label: "Support Status",
      value: handoffStatus === "pending" ? "Pending" : "Available",
      icon: Headphones,
      color: "blue",
    },
    {
      label: "AI Assistant",
      value: "Online",
      icon: Bot,
      color: "emerald",
    },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080b18] px-5 py-8 text-white sm:px-8 lg:px-10">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
        >
          <div>
            <p className="mb-2 flex items-center gap-2 text-sm font-medium text-violet-300">
              <Sparkles size={16} />
              CUSTOMER WORKSPACE
            </p>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome back!
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Manage your conversations and get help from SASH.
            </p>
          </div>

          <button
            onClick={() => navigate("/customer/assistant")}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3 text-sm font-semibold shadow-lg shadow-violet-500/20 transition hover:scale-[1.02]"
          >
            <MessageCircle size={17} />
            Start a conversation
            <ArrowRight size={16} />
          </button>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(({ label, value, icon: Icon }, index) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="rounded-2xl border border-white/[0.08] bg-[#10172a]/80 p-5 shadow-xl shadow-black/10"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{label}</p>
                <div className="rounded-xl bg-violet-500/10 p-3 text-violet-300">
                  <Icon size={20} />
                </div>
              </div>

              <h2 className="mt-5 text-2xl font-bold">{value}</h2>
            </motion.div>
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#192342] to-[#10172a] p-7"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
              <Bot size={25} />
            </div>

            <h2 className="mt-5 text-xl font-bold">
              Your AI support assistant
            </h2>

            <p className="mt-2 max-w-lg text-sm leading-6 text-slate-400">
              Get assistance with products, shipping, returns, refunds and
              general questions through your SASH AI assistant.
            </p>

            <button
              onClick={() => navigate("/customer/assistant")}
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-violet-300 hover:text-violet-200"
            >
              Open AI Assistant
              <ArrowRight size={16} />
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="rounded-3xl border border-white/[0.08] bg-[#10172a]/80 p-7"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-300">
              <ShieldCheck size={24} />
            </div>

            <h2 className="mt-5 text-xl font-bold">Your account</h2>

            <p className="mt-2 break-all text-sm text-slate-400">
              {user?.email || "Customer account"}
            </p>

            <div className="mt-5 flex items-center gap-2 text-xs text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Account active
            </div>
          </motion.div>
        </div>

        <div className="rounded-3xl border border-white/[0.08] bg-[#10172a]/80 p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold">Recent conversations</h2>
              <p className="mt-1 text-xs text-slate-400">
                Continue where you left off.
              </p>
            </div>

            <button
              onClick={() => navigate("/customer/conversations")}
              className="flex items-center gap-2 text-sm font-semibold text-violet-300 hover:text-violet-200"
            >
              View all
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {conversations?.length ? (
              conversations.slice(0, 3).map((conversation) => (
                <div
                  key={conversation.id}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4"
                >
                  <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-300">
                    <MessageCircle size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-200">
                      {conversation.title || "New Conversation"}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <Clock3 size={12} />
                      {new Date(
                        conversation.updated_at || conversation.created_at
                      ).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-sm text-slate-500">
                No conversations yet. Start your first conversation!
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
