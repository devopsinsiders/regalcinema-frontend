import { Ticket, Wallet, LogOut, User } from 'lucide-react';

function ChasingBulbs({ count = 28 }) {
  return (
    <div className="flex items-center justify-between px-3 py-1">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          style={{ animationDelay: `${(i % 6) * 140}ms` }}
          className="marquee-bulb-chase h-1.5 w-1.5 rounded-full bg-amber-300"
        />
      ))}
    </div>
  );
}

export default function Navbar({ user, walletBalance, activeTab, onNavigate, onOpenAuth, onLogout }) {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-amber-500/40 bg-[#140709]/95 shadow-[0_6px_30px_rgba(0,0,0,0.65)] backdrop-blur-md">
      {/* Top Chasing Marquee Bulb Strip */}
      <div className="border-b border-amber-500/20 bg-[#260E13]">
        <div className="mx-auto max-w-7xl">
          <ChasingBulbs count={28} />
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Vintage Marquee Brand with Neon Flicker */}
        <button
          onClick={() => onNavigate('home')}
          className="group flex items-center gap-3 text-left"
        >
          <img
            src="/favicon.svg"
            alt="Regal Cinema"
            className="h-11 w-11 rounded-xl shadow-[0_0_20px_rgba(251,191,36,0.35)] transition duration-300 group-hover:rotate-6 group-hover:scale-105"
          />
          <div>
            <div className="neon-marquee-title font-marquee text-lg font-black tracking-[0.14em] text-amber-300 sm:text-xl">
              REGAL CINEMA
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-amber-200/80">
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
              Now Playing • Est. 1978
            </div>
          </div>
        </button>

        {/* Nav Links */}
        <nav className="hidden items-center gap-1.5 md:flex">
          <button
            onClick={() => onNavigate('home')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'home' || activeTab === 'seats'
                ? 'border border-amber-400/40 bg-amber-400/15 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.15)]'
                : 'text-amber-100/70 hover:bg-rose-950/60 hover:text-amber-200'
            }`}
          >
            Box Office
          </button>
          <button
            onClick={() => (user ? onNavigate('tickets') : onOpenAuth())}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'tickets'
                ? 'border border-amber-400/40 bg-amber-400/15 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.15)]'
                : 'text-amber-100/70 hover:bg-rose-950/60 hover:text-amber-200'
            }`}
          >
            <Ticket className="h-4 w-4" />
            My Tickets
          </button>
          <button
            onClick={() => (user ? onNavigate('wallet') : onOpenAuth())}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'wallet'
                ? 'border border-amber-400/40 bg-amber-400/15 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.15)]'
                : 'text-amber-100/70 hover:bg-rose-950/60 hover:text-amber-200'
            }`}
          >
            <Wallet className="h-4 w-4" />
            Wallet
          </button>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <button
                onClick={() => onNavigate('wallet')}
                className="flex items-center gap-2 rounded-full border border-amber-400/50 bg-[#2A1115] px-3.5 py-1.5 text-sm font-bold text-amber-300 shadow-inner transition hover:scale-105 hover:bg-amber-400/20"
                title="Open Regal Wallet"
              >
                <Wallet className="h-4 w-4 text-amber-400" />
                <span>₹{Number(walletBalance ?? 0).toFixed(0)}</span>
              </button>

              <div className="hidden items-center gap-2 rounded-full border border-rose-900/80 bg-[#260E13] px-3 py-1.5 text-xs text-amber-100 sm:flex">
                <User className="h-3.5 w-3.5 text-amber-400" />
                <span className="max-w-[110px] truncate font-medium">{user.name}</span>
              </div>

              <button
                onClick={onLogout}
                className="rounded-lg p-2 text-amber-200/70 transition hover:bg-rose-950 hover:text-rose-300"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button
              onClick={onOpenAuth}
              className="rounded-full border border-amber-300 bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-2 text-sm font-bold text-[#1A0B0E] shadow-[0_0_18px_rgba(251,191,36,0.3)] transition hover:scale-105 hover:brightness-110"
            >
              Sign In / Register
            </button>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex border-t border-amber-500/20 bg-[#140709] md:hidden">
        <button
          onClick={() => onNavigate('home')}
          className={`flex-1 py-2.5 text-center text-xs font-semibold ${
            activeTab === 'home' || activeTab === 'seats' ? 'text-amber-300' : 'text-amber-100/60'
          }`}
        >
          Box Office
        </button>
        <button
          onClick={() => (user ? onNavigate('tickets') : onOpenAuth())}
          className={`flex-1 py-2.5 text-center text-xs font-semibold ${
            activeTab === 'tickets' ? 'text-amber-300' : 'text-amber-100/60'
          }`}
        >
          My Tickets
        </button>
        <button
          onClick={() => (user ? onNavigate('wallet') : onOpenAuth())}
          className={`flex-1 py-2.5 text-center text-xs font-semibold ${
            activeTab === 'wallet' ? 'text-amber-300' : 'text-amber-100/60'
          }`}
        >
          Wallet
        </button>
      </div>
    </header>
  );
}
