
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu, X, ShieldCheck } from "lucide-react";
import AdminSidebar from "./AdminSidebar";

export default function AdminLayout({ onLogout }) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    return (
        <div className="min-h-screen bg-[#080b18] text-slate-100">
            <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />
                <div className="absolute -right-40 top-1/3 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />
            </div>

            <AdminSidebar onLogout={onLogout} />

            {/* Mobile Header */}
            <header className="relative z-30 flex h-16 items-center justify-between border-b border-white/[0.08] bg-[#0d1224]/95 px-4 backdrop-blur-xl lg:hidden">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                        <ShieldCheck size={20} />
                    </div>
                    <div>
                        <h1 className="text-sm font-bold text-white">
                            SASH <span className="text-violet-400">Admin</span>
                        </h1>
                        <p className="text-[10px] text-slate-500">
                            Management Console
                        </p>
                    </div>
                </div>

                <button
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:bg-white/10"
                    aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                >
                    {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
                </button>
            </header>

            {/* Mobile Navigation Drawer */}
            {mobileMenuOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
                    onClick={() => setMobileMenuOpen(false)}
                >
                    <div
                        className="absolute right-0 top-0 h-full w-72 border-l border-white/10 bg-[#0d1224] p-4 shadow-2xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <AdminSidebar
                            onLogout={() => {
                                setMobileMenuOpen(false);
                                onLogout();
                            }}
                            mobile
                            onNavigate={() => setMobileMenuOpen(false)}
                        />
                    </div>
                </div>
            )}

            <main className="relative z-10 min-h-screen lg:pl-64">
                <Outlet />
            </main>
        </div>
    );
}
