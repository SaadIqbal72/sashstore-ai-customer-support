
import { motion } from "framer-motion";
import { Headset, MessagesSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function AdminSupport() {
    const navigate = useNavigate();

    return (
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
            >
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-400">
                    <Headset size={15} />
                    Support Operations
                </div>

                <h1 className="text-2xl font-bold text-white sm:text-3xl">
                    Human Support
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                    Review customer requests and manage human support handoffs.
                </p>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="rounded-2xl border border-white/[0.08] bg-[#11182c]/80 p-6 sm:p-8"
            >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                    <Headset size={24} />
                </div>

                <h2 className="mt-5 text-lg font-semibold text-white">
                    Manage Support Requests
                </h2>

                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
                    Open customer conversations to review pending human support
                    requests, reply to customers and resolve handoffs.
                </p>

                <button
                    onClick={() => navigate("/admin/conversations")}
                    className="mt-6 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                >
                    <MessagesSquare size={17} />
                    Open Conversations
                </button>
            </motion.div>
        </div>
    );
}
