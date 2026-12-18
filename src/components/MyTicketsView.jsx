import { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Ticket,
  Calendar,
  Clock,
  MapPin,
  Loader2,
  XCircle,
  Maximize2,
  X,
  Copy,
  Check,
  Printer,
} from 'lucide-react';
import { BOOKING_API, apiFetch, formatDateFriendly, formatTime12h } from '../api';

const ADMIT_WORDS = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN'];

function getAdmitStamp(seatCount) {
  const word = ADMIT_WORDS[seatCount] || seatCount;
  return `ADMIT ${word}`;
}

export default function MyTicketsView({ onBalanceChange }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('UPCOMING'); // UPCOMING | PAST | CANCELLED | ALL
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [copied, setCopied] = useState(false);

  async function loadTickets() {
    setLoading(true);
    try {
      const data = await apiFetch(`${BOOKING_API}/api/bookings/my-tickets`);
      const list = data.bookings || [];
      setBookings(list);

      // If no upcoming tickets exist, default to ALL so the user sees their history immediately
      const todayStr = new Date().toISOString().slice(0, 10);
      const hasUpcoming = list.some((b) => b.status === 'CONFIRMED' && b.show_date >= todayStr);
      if (!hasUpcoming && list.length > 0) {
        setFilter('ALL');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTickets();
  }, []);

  async function handleCancel(e, bookingId) {
    e.stopPropagation();
    setCancellingId(bookingId);
    setError('');
    try {
      const data = await apiFetch(`${BOOKING_API}/api/bookings/${bookingId}/cancel`, {
        method: 'POST',
      });
      if (data.wallet_balance_inr !== undefined) {
        onBalanceChange(data.wallet_balance_inr);
      }
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: 'CANCELLED' } : b))
      );
      if (selectedBooking?.id === bookingId) {
        setSelectedBooking((prev) => (prev ? { ...prev, status: 'CANCELLED' } : null));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  }

  function handleCopyDetails(b) {
    const seats = b.seats.map((s) => s.seat_label).join(', ');
    const text = `🎬 ${b.movie_title} @ Regal Cinema (Screen 1)\n📅 ${formatDateFriendly(b.show_date)} (${b.show_date}) • ⏰ ${formatTime12h(b.show_time)}\n💺 Seats: ${seats}\n🎟️ Booking Code: ${b.booking_code}`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const todayStr = new Date().toISOString().slice(0, 10);

  const counts = useMemo(() => {
    const upcoming = bookings.filter((b) => b.status === 'CONFIRMED' && b.show_date >= todayStr).length;
    const past = bookings.filter((b) => b.status === 'CONFIRMED' && b.show_date < todayStr).length;
    const cancelled = bookings.filter((b) => b.status === 'CANCELLED').length;
    return { UPCOMING: upcoming, PAST: past, CANCELLED: cancelled, ALL: bookings.length };
  }, [bookings, todayStr]);

  const filteredBookings = useMemo(() => {
    if (filter === 'UPCOMING') {
      return bookings.filter((b) => b.status === 'CONFIRMED' && b.show_date >= todayStr);
    }
    if (filter === 'PAST') {
      return bookings.filter((b) => b.status === 'CONFIRMED' && b.show_date < todayStr);
    }
    if (filter === 'CANCELLED') {
      return bookings.filter((b) => b.status === 'CANCELLED');
    }
    return bookings;
  }, [bookings, filter, todayStr]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-marquee text-2xl font-bold tracking-wider text-amber-300 sm:text-3xl">
            Your Cinema Passes
          </h1>
          <p className="mt-1 text-sm text-amber-100/70">
            Tap any ticket to open the full-screen Gate Pass QR for scanning.
          </p>
        </div>

        {/* Filter Tabs */}
        {!loading && bookings.length > 0 && (
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-amber-500/25 bg-[#260E13] p-1">
            {[
              { id: 'UPCOMING', label: 'Upcoming' },
              { id: 'PAST', label: 'Past' },
              { id: 'CANCELLED', label: 'Cancelled' },
              { id: 'ALL', label: 'All' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  filter === tab.id
                    ? 'bg-amber-400 text-[#1A0B0E] shadow-sm'
                    : 'text-amber-200/75 hover:bg-[#38141B] hover:text-amber-100'
                }`}
              >
                {tab.label} ({counts[tab.id]})
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-amber-300">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-amber-500/30 bg-[#260E13]/60 py-16 text-center">
          <Ticket className="mx-auto mb-3 h-10 w-10 text-amber-400/50" />
          <h3 className="text-base font-semibold text-amber-100">No tickets booked yet</h3>
          <p className="mt-1 text-sm text-amber-200/60">
            Visit the Box Office to pick a showtime and grab your seats.
          </p>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-amber-500/30 bg-[#260E13]/50 py-12 text-center text-sm text-amber-200/70">
          No tickets in this category.
        </div>
      ) : (
        <div className="space-y-6">
          {filteredBookings.map((b, idx) => {
            const isCancelled = b.status === 'CANCELLED';
            return (
              <div
                key={b.id}
                onClick={() => setSelectedBooking(b)}
                style={{ animationDelay: `${idx * 80}ms` }}
                className={`animate-ticket-print group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border-2 border-amber-600/40 bg-[#FEF3C7] text-[#2A1215] shadow-[0_14px_40px_rgba(0,0,0,0.6)] transition duration-200 hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-[0_18px_45px_rgba(251,191,36,0.2)] sm:flex-row ${
                  isCancelled ? 'opacity-75 grayscale-[30%]' : ''
                }`}
              >
                {/* Left Main Paper Ticket */}
                <div className="relative flex-1 p-5 sm:p-6">
                  <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#7F1D1D]/20" />

                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#7F1D1D] px-2.5 py-0.5 font-mono text-xs font-bold tracking-widest text-amber-100">
                        {b.booking_code}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                          isCancelled
                            ? 'bg-rose-200 text-rose-900'
                            : 'bg-emerald-800/15 text-emerald-900'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>

                    {/* ADMIT ONE Vintage Stamp */}
                    <div
                      className={`animate-stamp-thump rounded border-2 px-2.5 py-0.5 font-marquee text-[11px] font-black uppercase tracking-widest ${
                        isCancelled
                          ? 'border-rose-800/70 text-rose-800'
                          : 'border-[#991B1B] text-[#991B1B]'
                      }`}
                    >
                      {isCancelled ? 'CANCELLED' : getAdmitStamp(b.seats.length)}
                    </div>
                  </div>

                  <h3 className="relative z-10 mt-3 font-poster text-2xl tracking-wide text-[#1A0B0E] sm:text-3xl">
                    {b.movie_title}
                  </h3>

                  <div className="relative z-10 mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-semibold text-[#4C1D24]">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#991B1B]" />
                      {formatDateFriendly(b.show_date)} ({b.show_date})
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#991B1B]" />
                      {formatTime12h(b.show_time)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#991B1B]" />
                      Regal Cinema • Screen 1
                    </span>
                  </div>

                  <div className="relative z-10 mt-4 flex flex-wrap items-center gap-4 border-t border-dashed border-[#7F1D1D]/25 pt-3 text-sm">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#7F1D1D]/70">
                        Seats:{' '}
                      </span>
                      <span className="font-bold text-[#1A0B0E]">
                        {b.seats.map((s) => s.seat_label).join(', ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#7F1D1D]/70">
                        Paid:{' '}
                      </span>
                      <span className="font-bold text-[#1A0B0E]">₹{b.total_amount_inr.toFixed(0)}</span>
                    </div>
                  </div>

                  {!isCancelled && (
                    <div className="relative z-10 mt-4">
                      <button
                        onClick={(e) => handleCancel(e, b.id)}
                        disabled={cancellingId === b.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#991B1B]/30 bg-[#991B1B]/10 px-3 py-1.5 text-xs font-bold text-[#991B1B] transition hover:bg-[#991B1B] hover:text-amber-50 disabled:opacity-50"
                      >
                        {cancellingId === b.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        Cancel & Refund ₹{b.total_amount_inr.toFixed(0)} to Wallet
                      </button>
                    </div>
                  )}
                </div>

                {/* Perforated Tear Line + QR Stub */}
                <div className="ticket-stub-divider flex flex-col items-center justify-center border-t-2 border-dashed border-[#7F1D1D]/35 bg-[#FDE68A]/70 px-6 py-5 sm:w-48 sm:border-l-2 sm:border-t-0">
                  <div className="relative rounded-xl border border-[#7F1D1D]/20 bg-white p-2.5 shadow-sm transition group-hover:scale-105">
                    <div className={isCancelled ? 'opacity-20 blur-[1px]' : ''}>
                      <QRCodeSVG value={b.qr_payload} size={108} level="M" fgColor="#1A0B0E" />
                    </div>
                    {isCancelled && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className="-rotate-12 rounded border-2 border-rose-800 bg-rose-50/90 px-2 py-0.5 font-marquee text-xs font-black tracking-widest text-rose-800">
                          VOID
                        </span>
                      </div>
                    )}
                  </div>

                  <span className="mt-2 font-mono text-[11px] font-bold tracking-widest text-[#4C1D24]">
                    {isCancelled ? 'VOID' : b.booking_code}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#7F1D1D]/80 group-hover:text-[#1A0B0E]">
                    <Maximize2 className="h-2.5 w-2.5" />
                    Tap to enlarge QR
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Expanded Gate Pass QR Modal */}
      {selectedBooking && (
        <div
          onClick={() => setSelectedBooking(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-ticket-print relative w-full max-w-md overflow-hidden rounded-3xl border-4 border-amber-500/60 bg-[#FEF3C7] p-6 text-[#2A1215] shadow-[0_25px_70px_rgba(0,0,0,0.85)]"
          >
            <button
              onClick={() => setSelectedBooking(null)}
              className="absolute right-4 top-4 rounded-full bg-[#7F1D1D]/10 p-1.5 text-[#7F1D1D] transition hover:bg-[#7F1D1D] hover:text-amber-50"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center">
              <div className="font-marquee text-xs font-black uppercase tracking-[0.25em] text-[#7F1D1D]">
                Regal Cinema • Gate Pass
              </div>
              <h2 className="mt-1 font-poster text-3xl text-[#1A0B0E]">
                {selectedBooking.movie_title}
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#4C1D24]">
                {formatDateFriendly(selectedBooking.show_date)} ({selectedBooking.show_date}) •{' '}
                {formatTime12h(selectedBooking.show_time)} • Screen 1
              </p>
            </div>

            {/* Extra-Large 240px Scannable QR */}
            <div className="relative mx-auto my-5 flex w-fit flex-col items-center rounded-2xl border-2 border-[#7F1D1D]/20 bg-white p-4 shadow-inner">
              <div className={selectedBooking.status === 'CANCELLED' ? 'opacity-20 blur-[1.5px]' : ''}>
                <QRCodeSVG value={selectedBooking.qr_payload} size={220} level="M" fgColor="#1A0B0E" />
              </div>
              {selectedBooking.status === 'CANCELLED' && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="-rotate-12 rounded-lg border-4 border-rose-800 bg-rose-50/95 px-5 py-1.5 font-marquee text-2xl font-black tracking-widest text-rose-800 shadow-lg">
                    VOID
                  </span>
                </div>
              )}
              <div className="mt-3 font-mono text-base font-black tracking-[0.2em] text-[#1A0B0E]">
                {selectedBooking.booking_code}
              </div>
            </div>

            <div className="mb-5 flex items-center justify-between rounded-xl border border-dashed border-[#7F1D1D]/30 bg-[#FDE68A]/60 px-4 py-3 text-sm">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#7F1D1D]/70">
                  Seats
                </div>
                <div className="font-black text-[#1A0B0E]">
                  {selectedBooking.seats.map((s) => s.seat_label).join(', ')}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#7F1D1D]/70">
                  Total Paid
                </div>
                <div className="font-black text-[#1A0B0E]">
                  ₹{selectedBooking.total_amount_inr.toFixed(0)}
                </div>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => handleCopyDetails(selectedBooking)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#7F1D1D]/30 bg-white/80 py-2.5 text-xs font-bold text-[#1A0B0E] transition hover:bg-white"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Details'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7F1D1D] py-2.5 text-xs font-bold text-amber-100 transition hover:bg-[#991B1B]"
              >
                <Printer className="h-4 w-4" />
                Print / Save Pass
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
