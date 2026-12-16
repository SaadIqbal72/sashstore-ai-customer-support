
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Auth({ onLogin, initialError = '' }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
  if (initialError) {
    setError(initialError);
  }
}, [initialError]);

  const verifyAccountAndLogin = async (user) => {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('account_status')
      .eq('user_id', user.id)
      .maybeSingle();

    // Fail closed if account status cannot be verified.
    if (profileError || !profile) {
      await supabase.auth.signOut();

      throw new Error(
        'Unable to verify your account. Please contact support@novastore.com.'
      );
    }

    if (profile.account_status !== 'active') {
      await supabase.auth.signOut();

      throw new Error(
        'Your account has been suspended. Please contact support@novastore.com.'
      );
    }

    onLogin(user);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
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
            'Account created. Please check your email if verification is required.'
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
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg"
      >
        <h1 className="text-2xl font-bold text-slate-800">
          NovaStore Support
        </h1>

        <p className="mt-2 mb-6 text-sm text-slate-500">
          {isLogin ? 'Login to your account' : 'Create your account'}
        </p>

        <label className="mb-2 block text-sm font-medium">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="mb-4 w-full rounded-lg border p-3 outline-none focus:border-blue-500"
          placeholder="you@example.com"
        />

        <label className="mb-2 block text-sm font-medium">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          className="mb-4 w-full rounded-lg border p-3 outline-none focus:border-blue-500"
          placeholder="Minimum 6 characters"
        />

        {error && (
          <p className="mb-4 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Please wait...' : isLogin ? 'Login' : 'Sign Up'}
        </button>

        <p className="mt-5 text-center text-sm text-slate-600">
          {isLogin ? "Don't have an account?" : 'Already have an account?'}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="ml-2 font-semibold text-blue-600"
          >
            {isLogin ? 'Sign Up' : 'Login'}
          </button>
        </p>
      </form>
    </div>
  );
}
