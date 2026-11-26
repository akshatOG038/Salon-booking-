import { useEffect, useState } from 'react';
import { Search, CheckCircle2, XCircle } from 'lucide-react';
import { BookingRecord, formatCurrency } from '../shared/catalog';

interface ReservationLookupProps {
  latestBooking: BookingRecord | null;
}

export function ReservationLookup({ latestBooking }: ReservationLookupProps) {
  const [reference, setReference] = useState('MS-2026-8412');
  const [email, setEmail] = useState('demo@maisonsora.com');
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');
  const [record, setRecord] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (latestBooking) {
      setReference(latestBooking.reference);
      setEmail(latestBooking.client.email);
      setRecord(latestBooking);
      setError('');
    }
  }, [latestBooking]);

  const handleLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(
        `/api/bookings/lookup?reference=${encodeURIComponent(
          reference.trim()
        )}&email=${encodeURIComponent(email.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setRecord(null);
        setError(data.error || 'Reservation not found.');
        return;
      }
      setRecord(data.booking);
    } catch {
      setError('Unable to reach reservations server.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelReservation = async () => {
    if (!record) return;
    setCancelling(true);
    setError('');
    try {
      const res = await fetch(
        `/api/bookings/${encodeURIComponent(record.reference)}/cancel`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: record.client.email }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to cancel reservation.');
        return;
      }
      setRecord(data.booking);
    } catch {
      setError('Network error while cancelling reservation.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <section
      id="reservations"
      className="py-20 border-t border-[#E4E1DC] bg-[#EFECE8]/60"
    >
      <div className="max-w-[1200px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs font-medium text-[#57544F] tracking-wide">
            Reservations & Receipts
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#141413] [text-wrap:balance]">
            Manage an existing appointment
          </h2>
          <p className="text-sm text-[#57544F] leading-relaxed">
            Retrieve your booking confirmation, inspect itemized payment receipts, or
            release your chair up to 24 hours before your visit for an instant deposit
            refund.
          </p>

          <form onSubmit={handleLookup} className="pt-2 space-y-3">
            <div>
              <label
                htmlFor="lookup-ref"
                className="block text-xs font-medium text-[#57544F] mb-1.5"
              >
                Booking Reference
              </label>
              <input
                id="lookup-ref"
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value.toUpperCase())}
                placeholder="MS-2026-8412"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E4E1DC] rounded-lg font-mono text-sm text-[#141413] focus:outline-none focus:border-[#182C25]"
              />
            </div>

            <div>
              <label
                htmlFor="lookup-email"
                className="block text-xs font-medium text-[#57544F] mb-1.5"
              >
                Guest Email
              </label>
              <input
                id="lookup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="demo@maisonsora.com"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E4E1DC] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#182C25]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-5 bg-[#182C25] hover:bg-[#11201B] text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? 'Searching...' : 'Retrieve Reservation'}</span>
            </button>
          </form>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              {error}
            </p>
          )}
        </div>

        <div className="lg:col-span-7">
          {record ? (
            <div className="bg-white border border-[#E4E1DC] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E1DC] pb-4">
                <div>
                  <p className="text-xs text-[#57544F] font-mono tabular-nums">
                    {record.reference} · {record.payment.transactionId}
                  </p>
                  <h3 className="font-serif text-2xl font-semibold text-[#141413] mt-1">
                    {record.client.fullName}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  {record.status === 'confirmed' ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#182C25]" />
                      <span className="text-[#182C25]">Confirmed Reservation</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-red-700" />
                      <span className="text-red-700">Cancelled & Refunded</span>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#57544F]">Appointment</p>
                  <p className="font-mono text-[#141413] font-medium tabular-nums mt-0.5">
                    {record.date} · {record.timeSlot}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#57544F]">Master Artist</p>
                  <p className="text-[#141413] font-medium mt-0.5">
                    {record.stylistName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#57544F]">Payment Method</p>
                  <p className="text-[#141413] font-medium mt-0.5">
                    {record.payment.cardBrand} ···· {record.payment.cardLast4}
                  </p>
                </div>
              </div>

              <div className="border-t border-[#E4E1DC] pt-4 space-y-2 text-sm">
                {record.services.map((s) => (
                  <div key={s.id} className="flex items-center justify-between">
                    <span className="text-[#141413]">
                      {s.name}{' '}
                      <span className="text-xs text-[#57544F] font-mono tabular-nums">
                        ({s.durationMin} min)
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-[#141413]">
                      {formatCurrency(s.priceCents)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E4E1DC] pt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm">
                  <span className="text-[#57544F]">Paid Online: </span>
                  <strong className="font-mono tabular-nums text-[#141413]">
                    {formatCurrency(record.payment.amountPaidCents)}
                  </strong>
                  {record.payment.balanceAtSalonCents > 0 &&
                    record.status === 'confirmed' && (
                      <span className="text-xs text-[#57544F] ml-3 font-mono tabular-nums">
                        (Balance at salon:{' '}
                        {formatCurrency(record.payment.balanceAtSalonCents)})
                      </span>
                    )}
                </div>

                {record.status === 'confirmed' && (
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={handleCancelReservation}
                    className="px-4 py-2 text-xs font-medium text-red-800 border border-red-200 hover:bg-red-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {cancelling ? 'Cancelling...' : 'Cancel & Refund'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#E4E1DC] rounded-xl p-8 sm:p-10 text-center space-y-3">
              <p className="font-serif text-2xl font-semibold text-[#141413]">
                Instant Receipt & Booking Verification
              </p>
              <p className="text-sm text-[#57544F] max-w-md mx-auto leading-relaxed">
                Enter your booking reference and guest email on the left—or click{' '}
                <strong className="text-[#141413]">Retrieve Reservation</strong> with the
                pre-filled sample booking{' '}
                <span className="font-mono text-[#141413]">MS-2026-8412</span> to inspect
                a live verified receipt.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
