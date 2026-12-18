import { useEffect, useMemo, useState } from 'react';
import { Star, Clock, Calendar, Sparkles, CheckCircle2, Loader2, Armchair } from 'lucide-react';
import { AUTH_API, CATALOG_API, WALLET_API, apiFetch, formatDateFriendly, formatTime12h } from './api';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import SeatMapView from './components/SeatMapView';
import WalletView from './components/WalletView';
import MyTicketsView from './components/MyTicketsView';

function FilmReelWatermark() {
  return (
    <svg
      viewBox="0 0 200 200"
      className="animate-spin-slow pointer-events-none absolute -right-24 -top-20 h-[420px] w-[420px] text-amber-400/[0.06]"
      fill="currentColor"
    >
      <circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" strokeWidth="8" />
      <circle cx="100" cy="100" r="22" fill="none" stroke="currentColor" strokeWidth="6" />
      <circle cx="100" cy="46" r="18" />
      <circle cx="147" cy="73" r="18" />
      <circle cx="147" cy="127" r="18" />
      <circle cx="100" cy="154" r="18" />
      <circle cx="53" cy="127" r="18" />
      <circle cx="53" cy="73" r="18" />
    </svg>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [activeTab, setActiveTab] = useState('home');
  const [selectedShowtimeId, setSelectedShowtimeId] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [movies, setMovies] = useState([]);
  const [loadingMovies, setLoadingMovies] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [toast, setToast] = useState('');
  const [posterTilt, setPosterTilt] = useState({ rx: 0, ry: 0 });

  async function loadUserAndWallet() {
    const token = localStorage.getItem('regalcinema_token');
    if (!token) return;
    try {
      const [meData, balData] = await Promise.all([
        apiFetch(`${AUTH_API}/api/auth/me`),
        apiFetch(`${WALLET_API}/api/wallet/balance`),
      ]);
      setUser(meData);
      setWalletBalance(balData.balance_inr);
    } catch {
      localStorage.removeItem('regalcinema_token');
      setUser(null);
    }
  }

  async function loadMovies() {
    setLoadingMovies(true);
    try {
      const data = await apiFetch(`${CATALOG_API}/api/catalog/movies`);
      setMovies(data.movies || []);
    } catch (err) {
      console.error('Failed to load movies:', err);
    } finally {
      setLoadingMovies(false);
    }
  }

  useEffect(() => {
    loadUserAndWallet();
    loadMovies();
  }, []);

  const featuredMovie = useMemo(
    () => movies.find((m) => m.status === 'NOW_SHOWING') || movies[0],
    [movies]
  );

  const availableDates = useMemo(() => {
    const localToday = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in user's local timezone
    const set = new Set();
    featuredMovie?.showtimes?.forEach((s) => {
      if (s.show_date >= localToday) set.add(s.show_date);
    });
    return Array.from(set).sort();
  }, [featuredMovie]);

  useEffect(() => {
    if (!selectedDate && availableDates.length > 0) {
      setSelectedDate(availableDates[0]);
    }
  }, [availableDates, selectedDate]);

  function handleOpenShowtime(showtimeId) {
    setSelectedShowtimeId(showtimeId);
    setActiveTab('seats');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLogout() {
    localStorage.removeItem('regalcinema_token');
    setUser(null);
    setWalletBalance(0);
    setActiveTab('home');
  }

  async function handleAuthSuccess(loggedInUser) {
    setUser(loggedInUser);
    try {
      const balData = await apiFetch(`${WALLET_API}/api/wallet/balance`);
      setWalletBalance(balData.balance_inr);
    } catch {}
  }

  function handleBookingSuccess(booking) {
    setToast(`Ticket Printed! Booking ${booking.booking_code} is ready.`);
    setActiveTab('tickets');
    setTimeout(() => setToast(''), 6000);
  }

  function handlePosterMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setPosterTilt({ rx: -y * 12, ry: x * 12 });
  }

  const dayShows = (featuredMovie?.showtimes || []).filter(
    (s) => !selectedDate || s.show_date === selectedDate
  );

  return (
    <div className="min-h-screen bg-[#1A0B0E] text-amber-50">
      <Navbar
        user={user}
        walletBalance={walletBalance}
        activeTab={activeTab}
        onNavigate={(tab) => setActiveTab(tab)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      {toast && (
        <div className="mx-auto mt-4 max-w-4xl px-4">
          <div className="animate-ticket-print flex items-center gap-2 rounded-xl border border-amber-400/50 bg-[#FEF3C7] px-4 py-3 text-sm font-bold text-[#1A0B0E] shadow-lg">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            {toast}
          </div>
        </div>
      )}

      {activeTab === 'seats' && selectedShowtimeId && (
        <SeatMapView
          showtimeId={selectedShowtimeId}
          user={user}
          walletBalance={walletBalance}
          onBalanceChange={setWalletBalance}
          onOpenAuth={() => setAuthModalOpen(true)}
          onBack={() => setActiveTab('home')}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {activeTab === 'wallet' && user && (
        <WalletView walletBalance={walletBalance} onBalanceChange={setWalletBalance} />
      )}

      {activeTab === 'tickets' && user && (
        <MyTicketsView onBalanceChange={setWalletBalance} />
      )}

      {activeTab === 'home' && (
        <main>
          {loadingMovies ? (
            <div className="flex min-h-[60vh] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
            </div>
          ) : (
            <>
              {/* Vintage Marquee Hero Showcase */}
              {featuredMovie && (
                <section className="relative overflow-hidden border-b-2 border-amber-500/30">
                  <div
                    className="absolute inset-0 bg-cover bg-center opacity-20"
                    style={{ backgroundImage: `url(${featuredMovie.backdrop_url || featuredMovie.poster_url})` }}
                  />
                  {/* Sweeping Projector Light Beam */}
                  <div
                    className="projector-beam pointer-events-none absolute -top-24 left-1/4 h-[140%] w-64 blur-2xl"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(251,191,36,0.38) 0%, rgba(251,191,36,0.08) 60%, transparent 100%)',
                    }}
                  />
                  <FilmReelWatermark />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A0B0E] via-[#1A0B0E]/80 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#1A0B0E] via-[#1A0B0E]/90 to-transparent" />

                  <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-center md:py-14">
                    {/* 3D Tilt Framed Poster */}
                    <div
                      onMouseMove={handlePosterMove}
                      onMouseLeave={() => setPosterTilt({ rx: 0, ry: 0 })}
                      style={{
                        transform: `perspective(900px) rotateX(${posterTilt.rx}deg) rotateY(${posterTilt.ry}deg)`,
                      }}
                      className="group relative mx-auto w-56 shrink-0 rounded-2xl border-4 border-amber-400/70 bg-[#260E13] p-1.5 shadow-[0_0_40px_rgba(251,191,36,0.22)] transition-transform duration-200 ease-out md:mx-0 md:w-64"
                    >
                      <div className="relative overflow-hidden rounded-xl">
                        <img
                          src={featuredMovie.poster_url}
                          alt={featuredMovie.title}
                          className="h-80 w-full object-cover md:h-96"
                        />
                        <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-200/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                      </div>
                      <div className="mt-2 rounded-lg bg-amber-400 py-1 text-center font-marquee text-[11px] font-black uppercase tracking-[0.2em] text-[#1A0B0E]">
                        Housefull Entertainment
                      </div>
                    </div>

                    {/* Movie Details & 5 Daily Showtimes */}
                    <div className="flex-1">
                      <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-amber-300">
                        <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                        Now Screening • Single Screen Exclusive
                      </div>

                      <h1 className="font-poster text-4xl tracking-wide text-amber-200 drop-shadow-[0_2px_12px_rgba(251,191,36,0.3)] sm:text-6xl">
                        {featuredMovie.title}
                      </h1>
                      <p className="mt-2 text-base font-semibold italic text-amber-400">
                        “{featuredMovie.tagline}”
                      </p>
                      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-amber-100/80">
                        {featuredMovie.synopsis}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-amber-200/85">
                        <span className="flex items-center gap-1 text-amber-300">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {featuredMovie.rating}/10
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-amber-400" /> {featuredMovie.duration_minutes} mins
                        </span>
                        <span className="rounded border border-amber-500/40 bg-[#260E13] px-2 py-0.5 text-[11px]">
                          {featuredMovie.certification}
                        </span>
                        <span>{featuredMovie.genre}</span>
                        <span>• {featuredMovie.language}</span>
                      </div>

                      {/* Date Selector */}
                      <div className="mt-7">
                        <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300/80">
                          <Calendar className="h-3.5 w-3.5 text-amber-400" />
                          Select Show Date
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {availableDates.map((d) => (
                            <button
                              key={d}
                              onClick={() => setSelectedDate(d)}
                              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                                selectedDate === d
                                  ? 'bg-amber-400 text-[#1A0B0E] shadow-[0_0_15px_rgba(251,191,36,0.35)]'
                                  : 'border border-amber-500/30 bg-[#260E13] text-amber-200 hover:border-amber-400/60'
                              }`}
                            >
                              {formatDateFriendly(d)}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 5 Daily Showtimes */}
                      <div className="mt-5">
                        <div className="mb-2.5 text-xs font-bold uppercase tracking-widest text-amber-300/80">
                          5 Daily Shows — Tap a Timing to Pick Seats
                        </div>
                        <div className="flex flex-wrap gap-3">
                          {dayShows.map((st) => (
                            <button
                              key={st.id}
                              onClick={() => handleOpenShowtime(st.id)}
                              className="rounded-xl border-2 border-amber-400/60 bg-[#FEF3C7] px-5 py-2.5 text-sm font-black text-[#1A0B0E] shadow-md transition duration-200 hover:-translate-y-1 hover:scale-105 hover:bg-amber-300 hover:shadow-[0_0_22px_rgba(251,191,36,0.45)] active:scale-95"
                            >
                              {formatTime12h(st.show_time)}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Classic Hall Pricing Plaque */}
              <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <div className="mb-5 flex items-center gap-2">
                  <Armchair className="h-5 w-5 text-amber-400" />
                  <h2 className="font-marquee text-xl font-bold tracking-wider text-amber-300">
                    Regal Auditorium • 150 Seats
                  </h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-amber-500/30 bg-[#260E13] p-5 transition duration-300 hover:-translate-y-1 hover:border-amber-400/60">
                    <div className="font-marquee text-sm font-bold uppercase tracking-wider text-amber-300">
                      Front Stall (Rows A – C)
                    </div>
                    <div className="mt-1 text-2xl font-black text-amber-50">₹80</div>
                    <p className="mt-1 text-xs text-amber-100/65">42 seats • Classic front-row energy</p>
                  </div>
                  <div className="rounded-2xl border border-amber-500/40 bg-[#2D1117] p-5 transition duration-300 hover:-translate-y-1 hover:border-amber-400/70">
                    <div className="font-marquee text-sm font-bold uppercase tracking-wider text-amber-300">
                      Dress Circle (Rows D – G)
                    </div>
                    <div className="mt-1 text-2xl font-black text-amber-50">₹120</div>
                    <p className="mt-1 text-xs text-amber-100/65">60 seats • Eye-level center sound</p>
                  </div>
                  <div className="rounded-2xl border border-amber-400/60 bg-gradient-to-br from-[#3B151D] to-[#260E13] p-5 transition duration-300 hover:-translate-y-1 hover:border-amber-300">
                    <div className="font-marquee text-sm font-bold uppercase tracking-wider text-amber-300">
                      Balcony (Rows H – J)
                    </div>
                    <div className="mt-1 text-2xl font-black text-amber-50">₹160</div>
                    <p className="mt-1 text-xs text-amber-100/65">48 seats • Elevated royal view</p>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
