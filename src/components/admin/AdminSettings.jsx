
import { motion } from "framer-motion";
import { Settings, ShieldCheck, UserRound, Mail } from "lucide-react";

export default function AdminSettings({ user }) {
    return (
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
            >
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-400">
                    <Settings size={15} />
                    Preferences
                </div>

                <h1 className="text-2xl font-bold text-white sm:text-3xl">
                    Settings
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                    Manage your administrator account information.
                </p>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="max-w-2xl rounded-2xl border border-white/[0.08] bg-[#11182c]/80 p-6 sm:p-8"
            >
                <div className="flex items-center gap-3 border-b border-white/[0.08] pb-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                        <ShieldCheck size={24} />
                    </div>

                    <div>
                        <h2 className="font-semibold text-white">
                            Administrator Account
                        </h2>
                        <p className="text-xs text-slate-500">
                            Account details
                        </p>
                    </div>
                </div>

                <div className="mt-6 space-y-5">
                    <div>
                        <p className="mb-2 text-xs font-medium text-slate-500">
                            Account Role
                        </p>
                        <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
                            <ShieldCheck size={18} className="text-violet-300" />
                            <span className="text-sm text-slate-200">
                                Administrator
                            </span>
                        </div>
                    </div>

                    <div>
                        <p className="mb-2 text-xs font-medium text-slate-500">
                            Email Address
                        </p>
                        <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
                            <Mail size={18} className="text-blue-300" />
                            <span className="break-all text-sm text-slate-200">
                                {user?.email || "Not available"}
                            </span>
                        </div>
                    </div>

                    <div>
                        <p className="mb-2 text-xs font-medium text-slate-500">
                            User ID
                        </p>
                        <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
                            <UserRound size={18} className="text-cyan-300" />
                            <span className="break-all text-sm text-slate-200">
                                {user?.id || "Not available"}
                            </span>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
