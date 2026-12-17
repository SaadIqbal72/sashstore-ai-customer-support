
import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  MessageSquare,
  Search,
  Plus,
  ArrowUpRight,
  Clock3,
  MessageCircle,
} from "lucide-react";

export default function Conversations() {
  const navigate = useNavigate();

  const {
    conversations = [],
    openConversation,
    startNewChat,
    withGlobalLoader,
    historyLoading,
  } = useOutletContext();

  const [search, setSearch] = useState("");

  const filteredConversations = conversations.filter((conversation) =>
    (conversation.title || "New conversation")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const handleOpen = async (conversation) => {
    await withGlobalLoader(() => openConversation(conversation));
    navigate("/customer/assistant");
  };

  const handleNewChat = async () => {
    await withGlobalLoader(startNewChat);
    navigate("/customer/assistant");
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Intl.DateTimeFormat("en", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(date));
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080b18] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute -right-40 top-20 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-bold tracking-widest text-violet-300">
              <MessageCircle size={15} />
              YOUR SUPPORT HISTORY
            </p>
            <h1 className="text-3xl font-bold">Conversations</h1>
            <p className="mt-2 text-sm text-slate-400">
              View and continue your previous support conversations.
            </p>
          </div>

          <button
            onClick={handleNewChat}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3 text-sm font-semibold shadow-lg shadow-violet-900/20 transition hover:opacity-90"
          >
            <Plus size={18} />
            New conversation
          </button>
        </div>

        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#10172a] px-4 py-3">
          <Search size={18} className="text-slate-500" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search conversations..."
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
        </div>

        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-semibold">All conversations</h2>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-400">
            {conversations.length} total
          </span>
        </div>

        {historyLoading ? (
          <div className="rounded-3xl border border-white/[0.08] bg-[#10172a] p-12 text-center text-sm text-slate-400">
            Loading conversations...
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 bg-[#10172a]/70 px-5 py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
              <MessageSquare size={28} />
            </div>
            <h3 className="text-lg font-semibold">
              {search ? "No matching conversations" : "No conversations yet"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-400">
              {search
                ? "Try searching with a different keyword."
                : "Start a conversation with SASH AI and your support history will appear here."}
            </p>
            {!search && (
              <button
                onClick={handleNewChat}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold transition hover:bg-violet-500"
              >
                <Plus size={17} />
                Start chatting
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-3">
            {filteredConversations.map((conversation, index) => (
              <motion.button
                key={conversation.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                onClick={() => handleOpen(conversation)}
                className="group flex w-full items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#10172a]/85 p-4 text-left transition hover:border-violet-400/30 hover:bg-[#151e35] sm:p-5"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300 transition group-hover:bg-violet-500/20">
                  <MessageSquare size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-slate-100">
                    {conversation.title || "New conversation"}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <Clock3 size={13} />
                      {formatDate(conversation.updated_at)}
                    </span>
                    {conversation.handoff_status === "pending" && (
                      <span className="rounded-full bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-300">
                        Human support requested
                      </span>
                    )}
                    {conversation.handoff_status === "resolved" && (
                      <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-300">
                        Support resolved
                      </span>
                    )}
                  </div>
                </div>

                <ArrowUpRight
                  size={19}
                  className="shrink-0 text-slate-500 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-violet-300"
                />
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
