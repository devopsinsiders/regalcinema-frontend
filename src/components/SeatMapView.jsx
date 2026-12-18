import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock, Wallet, CheckCircle2, Loader2, Lock, AlertTriangle } from 'lucide-react';
import { BOOKING_API, CATALOG_API, WALLET_API, apiFetch, formatDateFriendly, formatTime12h } from '../api';

const TIER_LABELS = {
  SILVER: 'Front Stall • Close to Screen',
  GOLD: 'Dress Circle • Best View',
  PLATINUM: 'Balcony • Elevated Royal View',
};

export default function SeatMapView({
  showtimeId,
  user,
  walletBalance,
  onBalanceChange,
  onOpenAuth,
  onBack,
  onBookingSuccess,
}) {
  const [showtimeData, setShowtimeData] = useState(null);
  const [seatStatus, setSeatStatus] = useState({ booked_seat_ids: [], locked_by_others_ids: [], locked_by_me_ids: [] });
  const [selectedIds, setSelectedIds] = useState([]);
  const [lockedInfo, setLockedInfo] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [locking, setLocking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [topupLoading, setTopupLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [catData, statusData] = await Promise.all([
        apiFetch(`${CATALOG_API}/api/catalog/showtimes/${showtimeId}`),
        apiFetch(`${BOOKING_API}/api/bookings/showtimes/${showtimeId}/seats`),
      ]);
      setShowtimeData(catData);
      setSeatStatus(statusData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [showtimeId, user?.id]);

  useEffect(() => {
    if (!lockedInfo?.expires_at) return;
    const interval = setInterval(() => {
      const diff = Math.max(0, Math.floor((new Date(lockedInfo.expires_at) - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        setLockedInfo(null);
        loadAll();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [lockedInfo]);

  const seatsByRow = useMemo(() => {
    if (!showtimeData?.seats) return [];
    const map = new Map();
    for (const s of showtimeData.seats) {
      if (!map.has(s.row_label)) {
        map.set(s.row_label, { row_label: s.row_label, tier: s.tier, price_inr: s.price_inr, left: [], right: [] });
      }
      const entry = map.get(s.row_label);
      if (s.wing === 'LEFT') entry.left.push(s);
      else entry.right.push(s);
    }
    return Array.from(map.values());
  }, [showtimeData]);

  const selectedSeats = useMemo(() => {
    if (!showtimeData?.seats) return [];
    return showtimeData.seats.filter((s) => selectedIds.includes(s.id));
  }, [showtimeData, selectedIds]);

  const totalAmount = useMemo(
    () => selectedSeats.reduce((sum, s) => sum + s.price_inr, 0),
    [selectedSeats]
  );

  function toggleSeat(seat) {
    if (lockedInfo) return;
    const isBooked = seatStatus.booked_seat_ids.includes(seat.id);
    const isLockedOther = seatStatus.locked_by_others_ids.includes(seat.id);
    if (isBooked || isLockedOther) return;

    setSelectedIds((prev) => {
      if (prev.includes(seat.id)) return prev.filter((id) => id !== seat.id);
      if (prev.length >= 10) {
        setError('You can book up to 10 seats in a single transaction.');
        return prev;
      }
      setError('');
      return [...prev, seat.id];
    });
  }

  async function handleLockSeats() {
    if (!user) {
      onOpenAuth();
      return;
    }
    setError('');
    setLocking(true);
    try {
      const data = await apiFetch(`${BOOKING_API}/api/bookings/lock`, {
        method: 'POST',
        body: JSON.stringify({ showtime_id: showtimeId, seat_ids: selectedIds }),
      });
      setLockedInfo(data);
      const diff = Math.max(0, Math.floor((new Date(data.expires_at) - Date.now()) / 1000));
      setSecondsLeft(diff);
    } catch (err) {
      setError(err.message);
      await loadAll();
    } finally {
      setLocking(false);
    }
  }

  async function handleReleaseLock() {
    try {
      await apiFetch(`${BOOKING_API}/api/bookings/lock/${showtimeId}`, { method: 'DELETE' });
    } catch (_) {}
    setLockedInfo(null);
    await loadAll();
  }

  async function handleQuickTopup(shortfall) {
    setTopupLoading(true);
    setError('');
    try {
      const amountToAdd = Math.max(100, Math.ceil(shortfall / 50) * 50);
      const data = await apiFetch(`${WALLET_API}/api/wallet/topup`, {
        method: 'POST',
        body: JSON.stringify({ amount_inr: amountToAdd, method: 'MOCK_UPI' }),
      });
      onBalanceChange(data.balance_inr);
    } catch (err) {
      setError(err.message);
    } finally {
      setTopupLoading(false);
    }
  }

  async function handleConfirmBooking() {
    setConfirming(true);
    setError('');
    try {
      const data = await apiFetch(`${BOOKING_API}/api/bookings/confirm`, {
        method: 'POST',
        body: JSON.stringify({ showtime_id: showtimeId, seat_ids: selectedIds }),
      });
      if (data.wallet_balance_inr !== undefined) {
        onBalanceChange(data.wallet_balance_inr);
      }
      onBookingSuccess(data.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setConfirming(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-amber-300">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  }

  const st = showtimeData?.showtime;
  const shortfall = Math.max(0, totalAmount - Number(walletBalance ?? 0));
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const screenGlowIntensity = Math.min(0.85, 0.4 + selectedIds.length * 0.08);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-amber-500/25 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (lockedInfo) handleReleaseLock();
              onBack();
            }}
            className="rounded-xl border border-amber-500/30 bg-[#260E13] p-2 text-amber-200 hover:bg-[#38141B]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-poster text-2xl tracking-wide text-amber-300">{st?.movie_title}</h1>
            <p className="text-xs text-amber-100/75">
              {formatDateFriendly(st?.show_date)} • {formatTime12h(st?.show_time)} • {st?.format} • {st?.language} • Regal Auditorium (150 Seats)
            </p>
          </div>
        </div>

        {lockedInfo && (
          <div className="flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-400/15 px-4 py-1.5 text-xs font-bold text-amber-300">
            <Clock className="h-3.5 w-3.5 animate-pulse" />
            Seats held for {mins}:{secs}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {lockedInfo ? (
        <div className="animate-ticket-print mx-auto max-w-lg rounded-2xl border-2 border-amber-500/40 bg-[#FEF3C7] p-6 text-[#2A1215] shadow-2xl">
          <div className="mb-4 flex items-center justify-between border-b border-dashed border-[#7F1D1D]/30 pb-3">
            <h2 className="font-marquee text-lg font-black uppercase tracking-wider text-[#1A0B0E]">
              Ticket Counter Checkout
            </h2>
            <button
              onClick={handleReleaseLock}
              className="text-xs font-bold text-[#991B1B] underline hover:text-[#1A0B0E]"
            >
              Change Seats
            </button>
          </div>

          <div className="mb-5 space-y-2 rounded-xl border border-[#7F1D1D]/20 bg-[#FDE68A]/50 p-4 text-sm">
            <div className="flex justify-between text-[#4C1D24]">
              <span>Selected Seats ({selectedSeats.length})</span>
              <span className="font-bold text-[#1A0B0E]">
                {selectedSeats.map((s) => s.seat_label).join(', ')}
              </span>
            </div>
            <div className="flex justify-between text-[#4C1D24]">
              <span>Ticket Total</span>
              <span className="text-lg font-black text-[#1A0B0E]">₹{totalAmount.toFixed(2)}</span>
            </div>
          </div>

          <div className="mb-5 flex items-center justify-between rounded-xl border border-[#7F1D1D]/20 bg-white/70 p-4">
            <div className="flex items-center gap-3">
              <Wallet className="h-5 w-5 text-[#991B1B]" />
              <div>
                <div className="text-xs font-semibold text-[#7F1D1D]/80">Regal Wallet Balance</div>
                <div className="text-base font-black text-[#1A0B0E]">₹{Number(walletBalance ?? 0).toFixed(2)}</div>
              </div>
            </div>
            {shortfall > 0 ? (
              <button
                onClick={() => handleQuickTopup(shortfall)}
                disabled={topupLoading}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-60"
              >
                {topupLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Add ₹{Math.max(100, Math.ceil(shortfall / 50) * 50)}
              </button>
            ) : (
              <span className="flex items-center gap-1 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" /> Sufficient
              </span>
            )}
          </div>

          <button
            onClick={handleConfirmBooking}
            disabled={confirming || shortfall > 0}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7F1D1D] py-3.5 text-sm font-bold text-amber-100 shadow-lg transition hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {confirming && <Loader2 className="h-4 w-4 animate-spin" />}
            Pay ₹{totalAmount.toFixed(0)} & Print Ticket
          </button>
        </div>
      ) : (
        <>
          {/* Legend */}
          <div className="mb-6 flex flex-wrap items-center justify-center gap-5 text-xs text-amber-100/80">
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded border border-amber-500/40 bg-[#2C1217]" /> Available
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]" /> Selected
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded border border-amber-500/40 bg-amber-500/20" /> Held
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded bg-rose-950/60 opacity-45" /> Booked
            </span>
          </div>

          {/* Dynamic Glow Silver Screen */}
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <div
              className="mx-auto h-3 w-4/5 rounded-t-full bg-gradient-to-r from-amber-500/20 via-amber-200 to-amber-500/20 transition-all duration-300"
              style={{ boxShadow: `0 12px 40px rgba(251,191,36,${screenGlowIntensity})` }}
            />
            <p className="mt-2 font-marquee text-[11px] font-bold uppercase tracking-[0.35em] text-amber-300/80">
              Silver Screen This Way
            </p>
          </div>

          {/* 150-Seat Classic Hall with Row Spotlight */}
          <div className="overflow-x-auto pb-4">
            <div className="mx-auto min-w-[660px] max-w-4xl space-y-1.5 rounded-2xl border border-amber-500/20 bg-[#140709]/80 p-5 shadow-inner">
              {seatsByRow.map((row, idx) => {
                const prevTier = idx > 0 ? seatsByRow[idx - 1].tier : null;
                const showTierHeader = row.tier !== prevTier;
                return (
                  <div key={row.row_label}>
                    {showTierHeader && (
                      <div className="mb-2 mt-5 flex items-center justify-between border-b border-amber-500/25 pb-1 text-xs first:mt-0">
                        <span className="font-marquee font-bold uppercase tracking-widest text-amber-300">
                          {TIER_LABELS[row.tier] || row.tier}
                        </span>
                        <span className="rounded bg-amber-400/15 px-2 py-0.5 font-bold text-amber-300">
                          ₹{row.price_inr}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-3 rounded-lg py-0.5 transition-colors hover:bg-amber-400/[0.06]">
                      <span className="w-5 text-center text-xs font-bold text-amber-400/70">
                        {row.row_label}
                      </span>

                      <div className="flex gap-1.5">
                        {row.left.map((seat) => (
                          <SeatButton
                            key={seat.id}
                            seat={seat}
                            isSelected={selectedIds.includes(seat.id)}
                            isBooked={seatStatus.booked_seat_ids.includes(seat.id)}
                            isHeld={seatStatus.locked_by_others_ids.includes(seat.id)}
                            onClick={() => toggleSeat(seat)}
                          />
                        ))}
                      </div>

                      <div className="w-7 text-center text-[9px] text-amber-500/30">•</div>

                      <div className="flex gap-1.5">
                        {row.right.map((seat) => (
                          <SeatButton
                            key={seat.id}
                            seat={seat}
                            isSelected={selectedIds.includes(seat.id)}
                            isBooked={seatStatus.booked_seat_ids.includes(seat.id)}
                            isHeld={seatStatus.locked_by_others_ids.includes(seat.id)}
                            onClick={() => toggleSeat(seat)}
                          />
                        ))}
                      </div>

                      <span className="w-5 text-center text-xs font-bold text-amber-400/70">
                        {row.row_label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {selectedIds.length > 0 && (
            <div className="fixed bottom-0 left-0 right-0 z-30 border-t-2 border-amber-500/40 bg-[#140709]/95 px-4 py-3.5 backdrop-blur-md">
              <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-amber-200/80">
                    {selectedSeats.length} Seat{selectedSeats.length > 1 ? 's' : ''}:{' '}
                    <span className="font-bold text-amber-300">
                      {selectedSeats.map((s) => s.seat_label).join(', ')}
                    </span>
                  </div>
                  <div className="text-lg font-black text-amber-50">₹{totalAmount.toFixed(0)}</div>
                </div>

                <button
                  onClick={handleLockSeats}
                  disabled={locking}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-6 py-3 text-sm font-bold text-[#1A0B0E] shadow-[0_0_20px_rgba(251,191,36,0.3)] transition hover:scale-105 hover:brightness-110 disabled:opacity-60"
                >
                  {locking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                  {user ? 'Proceed to Pay' : 'Sign In to Book'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SeatButton({ seat, isSelected, isBooked, isHeld, onClick }) {
  let cls =
    'border-amber-500/35 bg-[#2C1217] text-amber-100 hover:scale-110 hover:border-amber-300 hover:bg-[#3F1A22] cursor-pointer';
  if (isBooked) {
    cls = 'border-rose-950 bg-rose-950/40 text-rose-900/50 cursor-not-allowed';
  } else if (isHeld) {
    cls = 'border-amber-500/30 bg-amber-500/15 text-amber-400/50 cursor-not-allowed';
  } else if (isSelected) {
    cls =
      'seat-selected-pop border-amber-200 bg-amber-400 text-[#1A0B0E] font-bold shadow-[0_0_14px_rgba(251,191,36,0.65)] cursor-pointer';
  }

  return (
    <button
      type="button"
      disabled={isBooked || isHeld}
      onClick={onClick}
      title={`${seat.seat_label} • ${TIER_LABELS[seat.tier] || seat.tier} • ₹${seat.price_inr}`}
      className={`flex h-7 w-7 items-center justify-center rounded-t-lg border text-[10px] transition duration-150 sm:h-8 sm:w-8 ${cls}`}
    >
      {seat.seat_number}
    </button>
  );
}
