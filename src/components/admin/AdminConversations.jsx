
import { motion } from "framer-motion";
import { MessagesSquare } from "lucide-react";
import ConversationManagement from "../../components/ConversationManagement";

export default function AdminConversations() {
    return (
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
            >
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-400">
                    <MessagesSquare size={15} />
                    Customer Support
                </div>

                <h1 className="text-2xl font-bold text-white sm:text-3xl">
                    Conversations
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                    Manage customer conversations and respond to messages.
                </p>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
            >
                <ConversationManagement />
            </motion.div>
        </div>
    );
}
