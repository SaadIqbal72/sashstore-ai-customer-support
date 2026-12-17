
import { motion } from "framer-motion";
import { useOutletContext, useNavigate } from "react-router-dom";
import {
  Headset,
  Clock3,
  CheckCircle2,
  AlertCircle,
  Mail,
  MessageCircle,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

export default function HumanSupport() {
  const navigate = useNavigate();

  const {
    handoffStatus,
    requestHumanSupport,
    dbConversationId,
    historyLoading,
    conversations = [],
  } = useOutletContext();

  const hasConversation = Boolean(dbConversationId);
  const isPending = handoffStatus === "pending";
  const isResolved = handoffStatus === "resolved";

  const handleRequest = async () => {
    await requestHumanSupport();
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080b18] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />

      <div className="relative mx-auto max-w-5xl">
        <div className="mb-8">
          <p className="mb-2 flex items-center gap-2 text-xs font-bold tracking-widest text-blue-300">
            <Headset size={15} />
            PERSONALIZED ASSISTANCE
          </p>
          <h1 className="text-3xl font-bold">Human Support</h1>
          <p className="mt-2 text-sm text-slate-400">
            Need extra help? Our support team is ready to assist you.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#10172a]/90"
        >
          <div className="bg-gradient-to-r from-blue-600/20 via-violet-600/10 to-transparent p-7 sm:p-10">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/15 text-blue-300">
              <Headset size={32} />
            </div>

            <h2 className="mt-6 text-2xl font-bold">
              Talk to a real person
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
              Our human support team can help with complex questions, order
              concerns, and anything that needs personal attention.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-slate-300">
                <Clock3 size={15} className="text-blue-300" />
                Mon–Sat, 9 AM–6 PM
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-slate-300">
                <ShieldCheck size={15} className="text-emerald-300" />
                Personal assistance
              </div>
            </div>
          </div>

          <div className="border-t border-white/[0.07] p-6 sm:p-8">
            <h3 className="font-semibold">Your support request</h3>

            <div className="mt-5 rounded-2xl border border-white/[0.08] bg-[#0b1120] p-5">
              {isPending ? (
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
                    <Clock3 size={22} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-amber-300">
                      Request pending
                    </h4>
                    <p className="mt-2 text-sm leading-6 text-slate-400">
                      Your request has been sent. Our support team will join
                      your conversation as soon as possible.
                    </p>
                  </div>
                </div>
              ) : isResolved ? (
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
                    <CheckCircle2 size={22} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-emerald-300">
                      Support request resolved
                    </h4>
                    <p className="mt-2 text-sm leading-6 text-slate-400">
                      Your previous support request has been resolved. You can
                      continue chatting or request assistance again if needed.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300">
                    <MessageCircle size={22} />
                  </div>
                  <div>
                    <h4 className="font-semibold">No active support request</h4>
                    <p className="mt-2 text-sm leading-6 text-slate-400">
                      Submit a request and our team will be notified through
                      your current conversation.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={handleRequest}
              disabled={historyLoading || !hasConversation || isPending}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3.5 text-sm font-semibold shadow-lg shadow-blue-900/20 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              {isPending ? (
                <>
                  <Clock3 size={17} />
                  Request already submitted
                </>
              ) : (
                <>
                  <Headset size={17} />
                  {isResolved ? "Request support again" : "Request human support"}
                </>
              )}
            </button>

            {!hasConversation && (
              <p className="mt-3 flex items-center gap-2 text-xs text-amber-300">
                <AlertCircle size={14} />
                Start a conversation with SASH AI first.
              </p>
            )}

            <button
              onClick={() => navigate("/customer/assistant")}
              className="mt-5 flex items-center gap-2 text-sm text-violet-300 transition hover:text-violet-200"
            >
              Return to AI Assistant
              <ArrowRight size={16} />
            </button>
          </div>
        </motion.div>

        <div className="mt-5 rounded-2xl border border-white/[0.08] bg-[#10172a]/70 p-5">
          <div className="flex items-center gap-3">
            <Mail size={19} className="text-violet-300" />
            <div>
              <h3 className="text-sm font-semibold">Prefer email?</h3>
              <p className="mt-1 text-xs text-slate-400">
                You can also reach our support team directly.
              </p>
            </div>
          </div>
          <a
            href="mailto:support@novastore.com"
            className="mt-4 inline-block text-sm font-medium text-violet-300 hover:text-violet-200"
          >
            support@novastore.com
          </a>
        </div>
      </div>
    </div>
  );
}
