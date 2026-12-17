
import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useOutletContext } from "react-router-dom";
import {
  ArrowUp,
  Bot,
  Check,
  Headphones,
  MessageCircle,
  Package,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Truck,
  UserRound,
  Wifi,
  WifiOff,
} from "lucide-react";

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

export default function Assistant() {
  const {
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
  } = useOutletContext();

  useEffect(() => {
    bottomRef?.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending, bottomRef]);

  const formatTime = (date) =>
    new Intl.DateTimeFormat("en", {
      hour: "numeric",
      minute: "2-digit",
    }).format(date instanceof Date ? date : new Date(date));

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080b18] px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-purple-600/10 blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 top-1/3 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl">
        <div className="mb-7">
          <p className="mb-2 flex items-center gap-2 text-xs font-bold tracking-widest text-violet-300">
            <Sparkles size={15} />
            SASH AI SUPPORT
          </p>
          <h1 className="text-3xl font-bold">AI Assistant</h1>
          <p className="mt-2 text-sm text-slate-400">
            Ask questions and get help from your virtual support assistant.
          </p>
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="min-w-0 overflow-hidden rounded-3xl border border-white/[0.08] bg-[#10172a]/85 shadow-2xl shadow-black/20"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4">
              <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/20">
                <Bot size={24} />
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#10172a] bg-emerald-500" />
              </div>
              <div>
                <h2 className="font-semibold">SASH Assistant</h2>
                <p className="text-xs text-slate-400">
                  Here to help with your questions
                </p>
              </div>
            </div>

            <div className="chat-scroll h-[55vh] min-h-[420px] space-y-5 overflow-y-auto bg-[#0b1120] px-4 py-6 sm:px-7">
              <div className="text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold text-violet-300">
                  <ShieldCheck size={13} />
                  SASH virtual support
                </span>
              </div>

              {historyLoading ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Loading chat...
                </p>
              ) : (
                <AnimatePresence initial={false}>
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className={`flex items-end gap-2.5 ${
                        message.role === "user"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      {(message.role === "assistant" ||
                        message.role === "admin") && (
                        <div
                          className={`mb-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            message.role === "admin"
                              ? "bg-blue-500/15 text-blue-300"
                              : "bg-violet-500/15 text-violet-300"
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
                        className={`flex max-w-[85%] flex-col ${
                          message.role === "user"
                            ? "items-end"
                            : "items-start"
                        }`}
                      >
                        <div
                          className={`whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                            message.role === "user"
                              ? "rounded-br-md bg-gradient-to-br from-violet-600 to-blue-600 text-white"
                              : message.role === "admin"
                                ? "rounded-bl-md bg-gradient-to-br from-blue-600 to-cyan-600 text-white"
                                : "rounded-bl-md border border-white/[0.08] bg-[#192238] text-slate-200"
                          }`}
                        >
                          {message.content}
                        </div>
                        <span className="mt-1.5 px-1 text-[10px] text-slate-500">
                          {formatTime(message.time)}
                          {message.role === "user" && (
                            <Check className="ml-1 inline" size={11} />
                          )}
                        </span>
                      </div>

                      {message.role === "user" && (
                        <div className="mb-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-slate-300">
                          <UserRound size={16} />
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}

              <AnimatePresence>
                {isSending && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-end gap-2.5"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                      <Bot size={17} />
                    </div>
                    <div className="flex items-center gap-1 rounded-2xl bg-[#192238] px-4 py-4">
                      <span className="typing-dot" />
                      <span className="typing-dot animation-delay-150" />
                      <span className="typing-dot animation-delay-300" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div ref={bottomRef} />
            </div>

            {(conversationError || error) && (
              <div className="mx-4 mt-3 rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-xs text-rose-300 sm:mx-7">
                {conversationError || error}
              </div>
            )}

            <div className="border-t border-white/[0.07] p-4 sm:px-7 sm:py-5">
              <form
                onSubmit={handleSubmit}
                className="flex items-end gap-2 rounded-2xl border border-white/10 bg-[#0b1120] p-2 focus-within:border-violet-400/50"
              >
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Write your message..."
                  className="max-h-32 min-h-[42px] flex-1 resize-y bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-slate-500"
                  aria-label="Message"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isSending || historyLoading || !dbConversationId}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Send message"
                >
                  <ArrowUp size={20} />
                </button>
              </form>
              <p className="mt-3 text-center text-[10px] text-slate-500">
                Press Enter to send · Shift + Enter for a new line
              </p>
            </div>
          </motion.section>

          <aside className="space-y-5">
            <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#192342] to-[#11182b] p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300">
                <Headphones size={22} />
              </div>
              <h2 className="text-lg font-semibold">How can we help?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Ask us about products, shipping, returns, refunds, or general
                support.
              </p>
              <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-slate-300">
                <Sparkles size={14} className="text-violet-300" />
                AI-powered customer assistance
              </div>
            </div>

            <div className="rounded-3xl border border-white/[0.08] bg-[#10172a]/85 p-5">
              <h3 className="font-semibold">Quick Questions</h3>
              <p className="mt-1 text-xs text-slate-400">
                Choose a topic to get started.
              </p>
              <div className="mt-4 space-y-2">
                {suggestions.map(({ label, icon: Icon, prompt }) => (
                  <button
                    key={label}
                    type="button"
                    disabled={isSending || historyLoading}
                    onClick={() => sendMessage(prompt)}
                    className="flex w-full items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-3 text-left text-sm text-slate-300 transition hover:border-violet-400/30 hover:bg-violet-500/10 disabled:opacity-50"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                      <Icon size={16} />
                    </span>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-white/[0.08] bg-[#10172a]/85 p-5">
              <h3 className="font-semibold">Connection status</h3>
              <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                {connectionState === "connected" ? (
                  <>
                    <Wifi size={14} className="text-emerald-400" />
                    Connected to support
                  </>
                ) : connectionState === "error" ? (
                  <>
                    <WifiOff size={14} className="text-rose-400" />
                    Connection issue
                  </>
                ) : (
                  <>
                    <MessageCircle size={14} />
                    {connectionState === "missing"
                      ? "Webhook setup required"
                      : "Ready to connect"}
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
