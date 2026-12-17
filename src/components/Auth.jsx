
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export default function Auth({ onLogin, initialError = "" }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (initialError) setError(initialError);
  }, [initialError]);

  const verifyAccountAndLogin = async (user) => {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("account_status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      throw new Error(
        "Unable to verify your account. Please contact support@novastore.com."
      );
    }

    if (profile.account_status !== "active") {
      await supabase.auth.signOut();
      throw new Error(
        "Your account has been suspended. Please contact support@novastore.com."
      );
    }

    onLogin(user);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        await verifyAccountAndLogin(data.user);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        if (data.session && data.user) {
          await verifyAccountAndLogin(data.user);
        } else {
          setError(
            "Account created. Please check your email if verification is required."
          );
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080b18] px-4 py-10 text-white">
      <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 animate-ambient rounded-full bg-purple-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 animate-ambient rounded-full bg-blue-600/20 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
        className="relative grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.04] shadow-2xl shadow-purple-950/30 backdrop-blur-xl md:grid-cols-2"
      >
        <div className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-gradient-to-br from-violet-700 via-indigo-800 to-slate-950 p-12 md:flex">
          <div className="absolute -right-20 top-20 h-72 w-72 rounded-full bg-purple-400/20 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
              <Bot size={26} />
            </div>
            <span className="text-2xl font-extrabold tracking-tight">SASH</span>
          </div>

          <div className="relative z-10">
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="mb-8 flex h-28 w-28 items-center justify-center rounded-[32px] border border-white/20 bg-white/10 shadow-2xl backdrop-blur-xl"
            >
              <Bot size={58} className="text-white" />
            </motion.div>

            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-violet-200">
              <Sparkles size={17} />
              AI-powered customer support
            </div>

            <h1 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">
              Smarter support.
              <span className="block text-violet-300">
                Better experiences.
              </span>
            </h1>

            <p className="mt-5 max-w-sm text-sm leading-7 text-indigo-100/75">
              Welcome to SASH. Get assistance, manage conversations and
              connect with our support team.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-2 text-xs text-indigo-100/60">
            <ShieldCheck size={15} />
            Secure customer support experience
          </div>
        </div>

        <div className="flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-sm">
            <div className="mb-9 md:hidden">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-500/20">
                <Bot size={25} />
              </div>
              <h1 className="text-2xl font-extrabold">SASH</h1>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={isLogin ? "login" : "signup"}
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.25 }}
              >
                <p className="mb-2 text-sm font-semibold text-violet-300">
                  {isLogin ? "WELCOME BACK" : "GET STARTED"}
                </p>

                <h2 className="text-3xl font-bold tracking-tight">
                  {isLogin ? "Sign in" : "Create account"}
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  {isLogin
                    ? "Enter your details to access your account."
                    : "Create an account to start chatting with us."}
                </p>

                <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-300">
                      Email address
                    </label>
                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 transition focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-500/10">
                      <Mail size={18} className="shrink-0 text-slate-500" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoComplete="email"
                        className="h-12 w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-600"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-300">
                      Password
                    </label>
                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 transition focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-500/10">
                      <LockKeyhole size={18} className="shrink-0 text-slate-500" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        autoComplete={isLogin ? "current-password" : "new-password"}
                        className="h-12 w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-600"
                        placeholder="Minimum 6 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-slate-500 transition hover:text-white"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-xs leading-5 text-rose-300"
                    >
                      {error}
                    </div>
                  )}

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-sm font-bold text-white shadow-lg shadow-violet-900/30 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading
                      ? "Please wait..."
                      : isLogin
                        ? "Sign in"
                        : "Create account"}
                    {!loading && <ArrowRight size={17} />}
                  </motion.button>
                </form>

                <p className="mt-7 text-center text-sm text-slate-400">
                  {isLogin
                    ? "Don't have an account?"
                    : "Already have an account?"}
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(!isLogin);
                      setError("");
                    }}
                    className="ml-2 font-semibold text-violet-300 transition hover:text-violet-200"
                  >
                    {isLogin ? "Sign up" : "Sign in"}
                  </button>
                </p>
              </motion.div>
            </AnimatePresence>

            <p className="mt-10 text-center text-[10px] text-slate-600">
              © {new Date().getFullYear()} SASH · Secure AI Support
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
