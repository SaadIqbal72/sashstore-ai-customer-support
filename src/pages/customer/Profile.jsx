
import { motion } from "framer-motion";
import { useOutletContext } from "react-router-dom";
import {
  UserRound,
  Mail,
  ShieldCheck,
  Headphones,
  CalendarDays,
  MessageSquare,
} from "lucide-react";

export default function Profile() {
  const { user, conversations = [], handoffStatus } = useOutletContext();

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "Customer";

  const memberSince = user?.created_at
    ? new Intl.DateTimeFormat("en", {
        month: "long",
        year: "numeric",
      }).format(new Date(user.created_at))
    : "—";

  const details = [
    { label: "Full name", value: displayName, icon: UserRound },
    { label: "Email address", value: user?.email || "Not available", icon: Mail },
    { label: "Member since", value: memberSince, icon: CalendarDays },
  ];

  return (
    <div className="min-h-screen bg-[#080b18] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="mb-2 text-xs font-bold tracking-widest text-violet-300">
          ACCOUNT SETTINGS
        </p>
        <h1 className="text-3xl font-bold">My Profile</h1>
        <p className="mt-2 text-sm text-slate-400">
          View your account information and support activity.
        </p>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 overflow-hidden rounded-3xl border border-white/[0.08] bg-[#10172a]"
        >
          <div className="bg-gradient-to-r from-violet-600/20 to-blue-600/10 p-8">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-500/15 text-violet-300">
              <UserRound size={38} />
            </div>
            <h2 className="mt-5 text-2xl font-bold">{displayName}</h2>
            <p className="mt-1 text-sm text-slate-400">{user?.email}</p>
            <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
              <ShieldCheck size={14} />
              Active account
            </span>
          </div>

          <div className="p-6 sm:p-8">
            <h3 className="mb-5 font-semibold">Personal information</h3>
            <div className="grid gap-3 md:grid-cols-2">
              {details.map(({ label, value, icon: Icon }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/[0.07] bg-[#0b1120] p-5"
                >
                  <p className="flex items-center gap-2 text-xs text-slate-500">
                    <Icon size={15} className="text-violet-300" />
                    {label}
                  </p>
                  <p className="mt-3 break-all text-sm font-medium text-slate-200">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <div className="my-8 border-t border-white/[0.07]" />

            <h3 className="mb-5 font-semibold">Support overview</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.07] bg-[#0b1120] p-5">
                <p className="flex items-center gap-2 text-xs text-slate-400">
                  <MessageSquare size={16} className="text-violet-300" />
                  Total conversations
                </p>
                <p className="mt-3 text-3xl font-bold">
                  {conversations.length}
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-[#0b1120] p-5">
                <p className="flex items-center gap-2 text-xs text-slate-400">
                  <Headphones size={16} className="text-blue-300" />
                  Human support
                </p>
                <p className="mt-3 text-lg font-semibold">
                  {handoffStatus === "pending"
                    ? "Request pending"
                    : handoffStatus === "resolved"
                      ? "Resolved"
                      : "No active request"}
                </p>
              </div>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
