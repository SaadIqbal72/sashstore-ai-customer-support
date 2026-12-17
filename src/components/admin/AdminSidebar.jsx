
import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import {
    LayoutDashboard,
    MessagesSquare,
    Users,
    Headset,
    Settings,
    ShieldCheck,
    LogOut,
    Sparkles,
} from "lucide-react";

const navigation = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "conversations", label: "Conversations", icon: MessagesSquare },
    { id: "customers", label: "Customers", icon: Users },
    { id: "support", label: "Human Support", icon: Headset },
    { id: "settings", label: "Settings", icon: Settings },
];

export default function AdminSidebar({
    onLogout,
    mobile = false,
    onNavigate,
}) {
    return (
        <motion.aside
            initial={mobile ? { x: 30, opacity: 0 } : { x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className={
                mobile
                    ? "flex h-full w-full flex-col"
                    : "fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/[0.08] bg-[#0d1224]/95 backdrop-blur-xl lg:flex"
            }
        >
            <div className="flex h-20 items-center gap-3 border-b border-white/[0.08] px-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/30 to-blue-500/20 text-violet-300">
                    <ShieldCheck size={23} />
                </div>
                <div>
                    <h1 className="text-lg font-bold text-white">
                        SASH <span className="text-violet-400">Admin</span>
                    </h1>
                    <p className="text-[11px] text-slate-500">
                        Management Console
                    </p>
                </div>
            </div>

            <div className="px-4 pt-7">
                <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                    Workspace
                </p>

                <nav className="space-y-1.5">
                    {navigation.map(({ id, label, icon: Icon }) => (
                        <NavLink
                            key={id}
                            to={`/admin/${id}`}
                            onClick={onNavigate}
                            className={({ isActive }) =>
                                `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all ${
                                    isActive
                                        ? "border border-violet-400/20 bg-violet-500/15 text-violet-200"
                                        : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                                }`
                            }
                        >
                            <Icon size={19} />
                            {label}
                        </NavLink>
                    ))}
                </nav>
            </div>

            <div className="mt-auto p-4">
                <div className="mb-3 rounded-xl border border-violet-400/10 bg-violet-500/[0.06] p-3">
                    <Sparkles size={17} className="mb-2 text-violet-300" />
                    <p className="text-xs font-semibold text-slate-200">
                        SASH AI Support
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                        Intelligent customer support management.
                    </p>
                </div>

                <button
                    onClick={onLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-300"
                >
                    <LogOut size={18} />
                    Logout
                </button>
            </div>
        </motion.aside>
    );
}
