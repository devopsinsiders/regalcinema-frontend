import { useState } from 'react';
import { X, Film, Loader2 } from 'lucide-react';
import { AUTH_API, apiFetch } from '../api';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? `${AUTH_API}/api/auth/login` : `${AUTH_API}/api/auth/register`;
      const body = mode === 'login' ? { email, password } : { name, email, phone, password };
      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      localStorage.setItem('regalcinema_token', data.access_token);
      onAuthSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border-2 border-amber-500/40 bg-[#260E13] p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-amber-200/70 hover:bg-[#38141B] hover:text-amber-100"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
            <Film className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-marquee text-lg font-bold text-amber-200">
              {mode === 'login' ? 'Welcome to Regal Cinema' : 'Join Regal Cinema'}
            </h2>
            <p className="text-xs text-amber-100/70">
              Sign in to book seats & pay via Regal Wallet
            </p>
          </div>
        </div>

        <div className="mb-5 flex rounded-xl bg-[#140709] p-1">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
              mode === 'login' ? 'bg-amber-400 text-[#1A0B0E]' : 'text-amber-200/70 hover:text-amber-100'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
              mode === 'register' ? 'bg-amber-400 text-[#1A0B0E]' : 'text-amber-200/70 hover:text-amber-100'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-amber-200/80">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-xl border border-amber-500/30 bg-[#140709] px-3.5 py-2.5 text-sm text-amber-50 outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-amber-200/80">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-amber-500/30 bg-[#140709] px-3.5 py-2.5 text-sm text-amber-50 outline-none focus:border-amber-400"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-amber-200/80">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-amber-500/30 bg-[#140709] px-3.5 py-2.5 text-sm text-amber-50 outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-amber-200/80">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-amber-500/30 bg-[#140709] px-3.5 py-2.5 text-sm text-amber-50 outline-none focus:border-amber-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-sm font-bold text-[#1A0B0E] transition hover:brightness-110 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
