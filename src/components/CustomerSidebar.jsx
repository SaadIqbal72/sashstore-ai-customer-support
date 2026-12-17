
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  MessageCircle,
  MessagesSquare,
  Headset,
  UserRound,
  Bot,
  ChevronLeft,
  Sparkles,
  LogOut,
} from "lucide-react";

const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "assistant", label: "AI Assistant", icon: MessageCircle },
  { id: "conversations", label: "Conversations", icon: MessagesSquare },
  { id: "support", label: "Human Support", icon: Headset },
  { id: "profile", label: "My Profile", icon: UserRound },
];

export default function CustomerSidebar({
  activePage,
  onNavigate,
  onLogout,
  collapsed = false,
}) {
  return (
    <motion.aside
      animate={{ width: collapsed ? 84 : 260 }}
      transition={{ duration: 0.25, ease: "easeInOut" }}
      className="hidden h-screen shrink-0 flex-col border-r border-white/[0.08] bg-[#0d1426] lg:flex"
    >
      {/* Brand */}
      <div className="flex h-[82px] items-center gap-3 border-b border-white/[0.07] px-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-blue-600 text-white shadow-lg shadow-violet-500/20">
          <Bot size={23} />
        </div>

        {!collapsed && (
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-wide text-white">
              SASH
            </h1>
            <p className="text-[11px] text-slate-500">
              Customer workspace
            </p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-7">
        {!collapsed && (
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Workspace
          </p>
        )}

        <nav className="space-y-2">
          {navigation.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;

            return (
              <button
                key={id}
                type="button"
                title={collapsed ? label : ""}
                onClick={() => onNavigate(id)}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-all duration-200 ${
                  active
                    ? "border border-violet-400/20 bg-gradient-to-r from-violet-500/20 to-blue-500/10 text-violet-200 shadow-lg shadow-violet-950/20"
                    : "border border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-white"
                } ${collapsed ? "justify-center" : ""}`}
              >
                <Icon
                  size={19}
                  className={`shrink-0 ${
                    active
                      ? "text-violet-300"
                      : "text-slate-500 group-hover:text-slate-200"
                  }`}
                />

                {!collapsed && (
                  <span className="text-sm font-medium">{label}</span>
                )}

                {active && !collapsed && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-400" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom section */}
      <div className="border-t border-white/[0.07] p-3">
        <div className="mb-3 rounded-xl border border-violet-400/10 bg-violet-500/[0.07] p-3">
          <div className="flex items-center gap-2">
            <Sparkles size={17} className="shrink-0 text-violet-300" />

            {!collapsed && (
              <div>
                <p className="text-xs font-semibold text-slate-200">
                  SASH AI Support
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  Always here to help
                </p>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? "Logout" : ""}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300 ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <LogOut size={18} />
          {!collapsed && "Logout"}
        </button>
      </div>
    </motion.aside>
  );
}
