import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CreditCard,
  Lock,
  Printer,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {
  BookingRecord,
  PaymentMethodType,
  PaymentMode,
  PriceBreakdown,
  SALON_SERVICES,
  STYLISTS,
  TIME_SLOTS,
  computePriceBreakdown,
  formatCurrency,
} from '../shared/catalog';

interface AvailabilitySlot {
  timeSlot: string;
  available: boolean;
  availableStylistIds: string[];
}

interface BookingDrawerProps {
  isOpen: boolean;
  selectedServiceIds: string[];
  selectedStylistId: string;
  onToggleService: (serviceId: string) => void;
  onSelectStylist: (stylistId: string) => void;
  onClose: () => void;
  onBookingConfirmed: (booking: BookingRecord) => void;
  onInspectReservation: (booking: BookingRecord) => void;
}

type BookingStep = 'services' | 'schedule' | 'details' | 'payment' | 'confirmed';

function getUpcomingDays(count = 7): Array<{ ymd: string; dayLabel: string; dateNum: string; monthLabel: string }> {
  const days = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    days.push({
      ymd: `${y}-${m}-${day}`,
      dayLabel: i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      dateNum: String(d.getDate()),
      monthLabel: d.toLocaleDateString('en-US', { month: 'short' }),
    });
  }
  return days;
}

function detectCardBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^6(?:011|5)/.test(digits)) return 'Discover';
  return 'Card';
}

function luhnValid(digits: string): boolean {
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

export function BookingDrawer({
  isOpen,
  selectedServiceIds,
  selectedStylistId,
  onToggleService,
  onSelectStylist,
  onClose,
  onBookingConfirmed,
  onInspectReservation,
}: BookingDrawerProps) {
  const upcomingDays = useMemo(() => getUpcomingDays(7), []);
  const [step, setStep] = useState<BookingStep>('services');
  const [selectedDate, setSelectedDate] = useState<string>(upcomingDays[1]?.ymd ?? upcomingDays[0].ymd);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('deposit');
  const [tipRate, setTipRate] = useState<number>(0);

  const [intentId, setIntentId] = useState<string>('');
  const [assignedStylistName, setAssignedStylistName] = useState<string>('');
  const [serverBreakdown, setServerBreakdown] = useState<PriceBreakdown | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [billingZip, setBillingZip] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [authStage, setAuthStage] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  const baseBreakdown = useMemo(
    () => computePriceBreakdown(selectedServiceIds, paymentMode, 0),
    [selectedServiceIds, paymentMode]
  );

  const tipCents = useMemo(() => {
    if (paymentMode === 'deposit' || tipRate === 0) return 0;
    return Math.round(baseBreakdown.subtotalCents * tipRate);
  }, [baseBreakdown.subtotalCents, paymentMode, tipRate]);

  const liveBreakdown = useMemo(
    () => computePriceBreakdown(selectedServiceIds, paymentMode, tipCents),
    [selectedServiceIds, paymentMode, tipCents]
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || step !== 'schedule') return;
    let active = true;
    setLoadingSlots(true);
    setErrorMsg('');

    fetch(
      `/api/availability?date=${encodeURIComponent(selectedDate)}&stylistId=${encodeURIComponent(
        selectedStylistId
      )}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data.slots)) {
          setSlots(data.slots);
          if (
            selectedTimeSlot &&
            !data.slots.some((s: AvailabilitySlot) => s.timeSlot === selectedTimeSlot && s.available)
          ) {
            setSelectedTimeSlot('');
          }
        }
      })
      .catch(() => {
        if (active) setErrorMsg('Unable to refresh live studio availability.');
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, step, selectedDate, selectedStylistId]);

  if (!isOpen) return null;

  const selectedServicesList = SALON_SERVICES.filter((s) =>
    selectedServiceIds.includes(s.id)
  );

  const handleResetAndClose = () => {
    if (step === 'confirmed') {
      setStep('services');
      setConfirmedBooking(null);
      setIntentId('');
      setSelectedTimeSlot('');
      setErrorMsg('');
    }
    onClose();
  };

  const handleProceedToPayment = async () => {
    setErrorMsg('');
    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address for your appointment receipt.');
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMsg('Please enter a valid mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/payments/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceIds: selectedServiceIds,
          stylistId: selectedStylistId,
          date: selectedDate,
          timeSlot: selectedTimeSlot,
          paymentMode,
          tipCents,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'Could not initialize payment session.');
        return;
      }

      setIntentId(data.intentId);
      setAssignedStylistName(data.assignedStylistName);
      setServerBreakdown(data.breakdown);
      if (!cardHolder.trim()) {
        setCardHolder(fullName.trim());
      }
      setStep('payment');
    } catch {
      setErrorMsg('Network error reaching payment gateway. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFillTestCard = () => {
    setCardNumber('4242 4242 4242 4242');
    setCardExpiry('08/29');
    setCardCvc('424');
    setCardHolder(fullName.trim() || 'Camille Laurent');
    setBillingZip('10012');
    setErrorMsg('');
  };

  const handleConfirmPayment = async () => {
    setErrorMsg('');
    let cardBrand = 'Apple Pay';
    let cardLast4 = '8840';

    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (!luhnValid(digits)) {
        setErrorMsg('Enter a valid 16-digit card number (or use Sample Test Card).');
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) {
        setErrorMsg('Enter a valid expiration date in MM/YY format.');
        return;
      }
      const [mmStr, yyStr] = cardExpiry.split('/');
      const expMonth = Number(mmStr);
      const expYear = 2000 + Number(yyStr);
      const now = new Date();
      if (
        expYear < now.getFullYear() ||
        (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
      ) {
        setErrorMsg('This card appears to be expired.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvc)) {
        setErrorMsg('Enter a valid 3 or 4 digit security code (CVC).');
        return;
      }
      if (cardHolder.trim().length < 2) {
        setErrorMsg('Enter the cardholder name.');
        return;
      }
      if (billingZip.trim().length < 4) {
        setErrorMsg('Enter a valid billing postal code.');
        return;
      }
      cardBrand = detectCardBrand(digits);
      cardLast4 = digits.slice(-4);
    }

    setSubmitting(true);
    setAuthStage('Tokenizing payment credentials...');

    try {
      await new Promise((r) => setTimeout(r, 350));
      setAuthStage('Verifying authorization & confirming salon chair...');

      const response = await fetch('/api/payments/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intentId,
          client: {
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            notes: notes.trim(),
          },
          paymentMethod: {
            method: paymentMethod,
            cardBrand,
            cardLast4,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'Payment authorization declined.');
        return;
      }

      setConfirmedBooking(data.booking);
      onBookingConfirmed(data.booking);
      setStep('confirmed');
    } catch {
      setErrorMsg('Payment confirmation failed due to a connection error.');
    } finally {
      setSubmitting(false);
      setAuthStage('');
    }
  };

  const activeBreakdown = serverBreakdown ?? liveBreakdown;
  const activeCardDigits = cardNumber.replace(/\D/g, '');
  const detectedBrand = activeCardDigits ? detectCardBrand(activeCardDigits) : '';

  const stepsOrder: Array<{ id: BookingStep; label: string }> = [
    { id: 'services', label: '01. Services' },
    { id: 'schedule', label: '02. Schedule' },
    { id: 'details', label: '03. Guest' },
    { id: 'payment', label: '04. Checkout' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-drawer-title"
      onClick={handleResetAndClose}
    >
      <div
        className="w-full max-w-xl bg-[#F8F7F5] h-full flex flex-col border-l border-[#E4E1DC] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 bg-white border-b border-[#E4E1DC] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#57544F]">Maison Sora · SoHo Flagship</p>
            <h2
              id="booking-drawer-title"
              className="font-serif text-2xl font-semibold text-[#141413]"
            >
              {step === 'confirmed' ? 'Reservation Confirmed' : 'Appointment Booking'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close booking drawer"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#57544F] hover:text-[#141413] hover:bg-[#EFECE8] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        {step !== 'confirmed' && (
          <div className="px-6 py-3 bg-white border-b border-[#E4E1DC] grid grid-cols-4 gap-2 text-xs">
            {stepsOrder.map((item, idx) => {
              const currentIdx = stepsOrder.findIndex((s) => s.id === step);
              const isActive = item.id === step;
              const isPast = idx < currentIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!isPast && !isActive}
                  onClick={() => {
                    if (isPast) {
                      setErrorMsg('');
                      setStep(item.id);
                    }
                  }}
                  className={`text-left py-1.5 border-b-2 transition-colors whitespace-nowrap truncate ${
                    isActive
                      ? 'border-[#182C25] text-[#141413] font-semibold'
                      : isPast
                        ? 'border-[#9A7B4F] text-[#57544F] hover:text-[#141413] cursor-pointer'
                        : 'border-transparent text-[#8B867E] cursor-default'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-900"
            >
              {errorMsg}
            </div>
          )}

          {/* STEP 1: SERVICES & STYLIST */}
          {step === 'services' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-[#141413] mb-1">
                  Select Salon Services
                </h3>
                <p className="text-xs text-[#57544F] mb-3">
                  Combine cuts, dimensional color, or head spa rituals in a single session.
                </p>
                <div className="space-y-2.5">
                  {SALON_SERVICES.map((service) => {
                    const checked = selectedServiceIds.includes(service.id);
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => onToggleService(service.id)}
                        className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                          checked
                            ? 'bg-white border-[#182C25] ring-1 ring-[#182C25]'
                            : 'bg-white border-[#E4E1DC] hover:border-[#B8B2A8]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-[#57544F] mb-0.5">
                            {service.categoryLabel} ·{' '}
                            <span className="font-mono tabular-nums">
                              {service.durationMin} min
                            </span>
                          </p>
                          <p className="text-sm font-semibold text-[#141413]">
                            {service.name}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-sm font-medium text-[#141413] tabular-nums">
                            {formatCurrency(service.priceCents)}
                          </span>
                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center border ${
                              checked
                                ? 'bg-[#182C25] border-[#182C25] text-white'
                                : 'border-[#C8C3BA] bg-white'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E1DC]">
                <h3 className="text-sm font-semibold text-[#141413] mb-3">
                  Preferred Artist
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectStylist('any')}
                    className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      selectedStylistId === 'any'
                        ? 'bg-white border-[#182C25] ring-1 ring-[#182C25]'
                        : 'bg-white border-[#E4E1DC] hover:border-[#B8B2A8]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#141413]">
                      First Available Stylist
                    </p>
                    <p className="text-xs text-[#57544F] mt-0.5">
                      Maximum scheduling flexibility
                    </p>
                  </button>

                  {STYLISTS.map((stylist) => {
                    const active = selectedStylistId === stylist.id;
                    return (
                      <button
                        key={stylist.id}
                        type="button"
                        onClick={() => onSelectStylist(stylist.id)}
                        className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-white border-[#182C25] ring-1 ring-[#182C25]'
                            : 'bg-white border-[#E4E1DC] hover:border-[#B8B2A8]'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[#141413]">
                          {stylist.name}
                        </p>
                        <p className="text-xs text-[#57544F] mt-0.5">{stylist.role}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: DATE & TIME */}
          {step === 'schedule' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-[#141413] mb-3">
                  Choose Appointment Date
                </h3>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {upcomingDays.map((day) => {
                    const active = selectedDate === day.ymd;
                    return (
                      <button
                        key={day.ymd}
                        type="button"
                        onClick={() => setSelectedDate(day.ymd)}
                        className={`py-3 px-2 rounded-lg border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#182C25] border-[#182C25] text-white'
                            : 'bg-white border-[#E4E1DC] text-[#141413] hover:border-[#B8B2A8]'
                        }`}
                      >
                        <span
                          className={`block text-[11px] ${
                            active ? 'text-white/80' : 'text-[#57544F]'
                          }`}
                        >
                          {day.dayLabel}
                        </span>
                        <span className="block font-mono text-base font-semibold tabular-nums mt-0.5">
                          {day.dateNum}
                        </span>
                        <span
                          className={`block text-[11px] ${
                            active ? 'text-white/80' : 'text-[#57544F]'
                          }`}
                        >
                          {day.monthLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E1DC]">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#141413]">
                    Available Start Times
                  </h3>
                  <span className="text-xs text-[#57544F] font-mono tabular-nums">
                    Total Duration: {liveBreakdown.totalDurationMin} min
                  </span>
                </div>

                {loadingSlots ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {TIME_SLOTS.map((slot) => (
                      <div
                        key={slot}
                        className="h-12 rounded-lg bg-[#EFECE8] animate-pulse"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {slots.map((slot) => {
                      const active = selectedTimeSlot === slot.timeSlot;
                      return (
                        <button
                          key={slot.timeSlot}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedTimeSlot(slot.timeSlot)}
                          className={`py-3 px-3 rounded-lg border font-mono text-sm tabular-nums transition-colors ${
                            !slot.available
                              ? 'bg-[#EFECE8] border-[#E4E1DC] text-[#9B958C] line-through cursor-not-allowed'
                              : active
                                ? 'bg-[#182C25] border-[#182C25] text-white font-semibold cursor-pointer'
                                : 'bg-white border-[#E4E1DC] text-[#141413] hover:border-[#182C25] cursor-pointer'
                          }`}
                        >
                          {slot.timeSlot}
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="mt-3 text-xs text-[#57544F]">
                  Crossed-out times are already reserved with your selected stylist.
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: GUEST DETAILS & PAYMENT TERMS */}
          {step === 'details' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-[#141413]">
                  Guest Information
                </h3>
                <div>
                  <label
                    htmlFor="guest-name"
                    className="block text-xs font-medium text-[#57544F] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="guest-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Camille Laurent"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E4E1DC] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#182C25]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="guest-email"
                      className="block text-xs font-medium text-[#57544F] mb-1.5"
                    >
                      Email for Receipt
                    </label>
                    <input
                      id="guest-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="camille@example.com"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E4E1DC] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#182C25]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="guest-phone"
                      className="block text-xs font-medium text-[#57544F] mb-1.5"
                    >
                      Mobile Phone
                    </label>
                    <input
                      id="guest-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (212) 555-0192"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E4E1DC] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#182C25]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="guest-notes"
                    className="block text-xs font-medium text-[#57544F] mb-1.5"
                  >
                    Hair History & Consultation Notes (Optional)
                  </label>
                  <textarea
                    id="guest-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Share recent color history, sensitivity preferences, or lookbook inspiration..."
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E4E1DC] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#182C25]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E1DC] space-y-4">
                <h3 className="text-sm font-semibold text-[#141413]">
                  Online Payment Option
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMode('deposit');
                      setTipRate(0);
                    }}
                    className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                      paymentMode === 'deposit'
                        ? 'bg-white border-[#182C25] ring-1 ring-[#182C25]'
                        : 'bg-white border-[#E4E1DC] hover:border-[#B8B2A8]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#141413]">
                        25% Booking Deposit
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#182C25] tabular-nums">
                        {formatCurrency(
                          computePriceBreakdown(selectedServiceIds, 'deposit', 0)
                            .amountDueNowCents
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-[#57544F] mt-1">
                      Secures your chair now; settle remaining balance in-salon.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMode('full')}
                    className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                      paymentMode === 'full'
                        ? 'bg-white border-[#182C25] ring-1 ring-[#182C25]'
                        : 'bg-white border-[#E4E1DC] hover:border-[#B8B2A8]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#141413]">
                        Pay Full Session
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#182C25] tabular-nums">
                        {formatCurrency(
                          computePriceBreakdown(selectedServiceIds, 'full', tipCents)
                            .amountDueNowCents
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-[#57544F] mt-1">
                      Express departure after your appointment with optional gratuity.
                    </p>
                  </button>
                </div>

                {paymentMode === 'full' && (
                  <div className="pt-2">
                    <p className="text-xs font-medium text-[#57544F] mb-2">
                      Stylist Gratuity (Optional)
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { label: 'None', rate: 0 },
                        { label: '15%', rate: 0.15 },
                        { label: '18%', rate: 0.18 },
                        { label: '20%', rate: 0.2 },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setTipRate(opt.rate)}
                          className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            tipRate === opt.rate
                              ? 'bg-[#182C25] border-[#182C25] text-white'
                              : 'bg-white border-[#E4E1DC] text-[#141413] hover:border-[#B8B2A8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: INTEGRATED ONLINE PAYMENT GATEWAY */}
          {step === 'payment' && (
            <div className="space-y-6">
              {/* Appointment Summary Box */}
              <div className="p-4 bg-white border border-[#E4E1DC] rounded-lg space-y-2 text-sm">
                <div className="flex items-center justify-between text-xs text-[#57544F]">
                  <span>
                    {selectedDate} at{' '}
                    <span className="font-mono tabular-nums">{selectedTimeSlot}</span>
                  </span>
                  <span>{assignedStylistName}</span>
                </div>
                <p className="font-medium text-[#141413]">
                  {selectedServicesList.map((s) => s.name).join(' + ')}
                </p>
                <div className="pt-2 border-t border-[#E4E1DC] flex items-center justify-between">
                  <span className="text-xs text-[#57544F]">
                    {paymentMode === 'deposit'
                      ? '25% Reservation Deposit Due Now'
                      : 'Full Prepayment Due Now'}
                  </span>
                  <span className="font-mono text-base font-semibold text-[#141413] tabular-nums">
                    {formatCurrency(activeBreakdown.amountDueNowCents)}
                  </span>
                </div>
              </div>

              {/* Payment Method Tabs */}
              <div>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#EFECE8] rounded-lg mb-4">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'bg-white text-[#141413] shadow-xs'
                        : 'text-[#57544F] hover:text-[#141413]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Credit / Debit Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('express_wallet')}
                    className={`py-2 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      paymentMethod === 'express_wallet'
                        ? 'bg-white text-[#141413] shadow-xs'
                        : 'text-[#57544F] hover:text-[#141413]'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Express Wallet</span>
                  </button>
                </div>

                {paymentMethod === 'card' ? (
                  <div className="p-5 bg-white border border-[#E4E1DC] rounded-lg space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#57544F] flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-[#182C25]" />
                        Encrypted Card Checkout
                      </span>
                      <button
                        type="button"
                        onClick={handleFillTestCard}
                        className="text-xs font-medium text-[#182C25] underline underline-offset-4 hover:text-[#11201B] cursor-pointer"
                      >
                        Fill Sample Test Card
                      </button>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="card-number"
                          className="text-xs font-medium text-[#57544F]"
                        >
                          Card Number
                        </label>
                        {detectedBrand && (
                          <span className="text-xs font-mono text-[#182C25]">
                            {detectedBrand}
                          </span>
                        )}
                      </div>
                      <input
                        id="card-number"
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                        placeholder="4242 4242 4242 4242"
                        className="w-full px-3.5 py-2.5 bg-[#F8F7F5] border border-[#E4E1DC] rounded-lg font-mono text-sm text-[#141413] tabular-nums focus:outline-none focus:border-[#182C25]"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label
                          htmlFor="card-expiry"
                          className="block text-xs font-medium text-[#57544F] mb-1.5"
                        >
                          Expiry
                        </label>
                        <input
                          id="card-expiry"
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                          placeholder="MM/YY"
                          className="w-full px-3 py-2.5 bg-[#F8F7F5] border border-[#E4E1DC] rounded-lg font-mono text-sm text-[#141413] tabular-nums focus:outline-none focus:border-[#182C25]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="card-cvc"
                          className="block text-xs font-medium text-[#57544F] mb-1.5"
                        >
                          CVC
                        </label>
                        <input
                          id="card-cvc"
                          type="password"
                          inputMode="numeric"
                          autoComplete="cc-csc"
                          maxLength={4}
                          value={cardCvc}
                          onChange={(e) =>
                            setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                          }
                          placeholder="424"
                          className="w-full px-3 py-2.5 bg-[#F8F7F5] border border-[#E4E1DC] rounded-lg font-mono text-sm text-[#141413] tabular-nums focus:outline-none focus:border-[#182C25]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="card-zip"
                          className="block text-xs font-medium text-[#57544F] mb-1.5"
                        >
                          Postal Code
                        </label>
                        <input
                          id="card-zip"
                          type="text"
                          autoComplete="postal-code"
                          value={billingZip}
                          onChange={(e) => setBillingZip(e.target.value.slice(0, 10))}
                          placeholder="10012"
                          className="w-full px-3 py-2.5 bg-[#F8F7F5] border border-[#E4E1DC] rounded-lg font-mono text-sm text-[#141413] tabular-nums focus:outline-none focus:border-[#182C25]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="card-holder"
                        className="block text-xs font-medium text-[#57544F] mb-1.5"
                      >
                        Cardholder Name
                      </label>
                      <input
                        id="card-holder"
                        type="text"
                        autoComplete="cc-name"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="Name on card"
                        className="w-full px-3.5 py-2.5 bg-[#F8F7F5] border border-[#E4E1DC] rounded-lg text-sm text-[#141413] focus:outline-none focus:border-[#182C25]"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-6 bg-white border border-[#E4E1DC] rounded-lg text-center space-y-3">
                    <ShieldCheck className="w-7 h-7 mx-auto text-[#182C25]" />
                    <h4 className="font-serif text-xl font-semibold text-[#141413]">
                      Apple Pay / Express Wallet
                    </h4>
                    <p className="text-xs text-[#57544F] max-w-sm mx-auto leading-relaxed">
                      Authorize instant payment of{' '}
                      <span className="font-mono font-semibold text-[#141413]">
                        {formatCurrency(activeBreakdown.amountDueNowCents)}
                      </span>{' '}
                      via tokenized express passkey verification.
                    </p>
                  </div>
                )}

                <p className="mt-3 text-xs text-[#57544F] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#182C25] shrink-0" />
                  <span>
                    Card details are tokenized client-side; only masked last-4 metadata and
                    receipt IDs are persisted.
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* STEP 5: CONFIRMED RECEIPT */}
          {step === 'confirmed' && confirmedBooking && (
            <div className="space-y-6">
              <div className="p-6 bg-white border border-[#E4E1DC] rounded-lg space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-[#E4E1DC] pb-4">
                  <div>
                    <p className="text-xs font-medium text-[#182C25]">
                      Payment Authorized · Booking Guaranteed
                    </p>
                    <h3 className="font-serif text-2xl font-semibold text-[#141413] mt-1">
                      {confirmedBooking.client.fullName}
                    </h3>
                    <p className="text-xs text-[#57544F] mt-0.5">
                      Receipt sent to {confirmedBooking.client.email}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#57544F]">Reference</p>
                    <p className="font-mono text-sm font-semibold text-[#141413] tabular-nums">
                      {confirmedBooking.reference}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-[#57544F]">Date & Time</p>
                    <p className="font-medium text-[#141413] mt-0.5 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#57544F]" />
                      <span className="font-mono tabular-nums">
                        {confirmedBooking.date} · {confirmedBooking.timeSlot}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#57544F]">Assigned Artist</p>
                    <p className="font-medium text-[#141413] mt-0.5">
                      {confirmedBooking.stylistName}
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#E4E1DC] pt-4 space-y-2 text-sm">
                  {confirmedBooking.services.map((svc) => (
                    <div key={svc.id} className="flex items-center justify-between">
                      <span className="text-[#141413]">
                        {svc.name}{' '}
                        <span className="text-xs text-[#57544F] font-mono tabular-nums">
                          ({svc.durationMin}m)
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[#141413]">
                        {formatCurrency(svc.priceCents)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-xs text-[#57544F] pt-1">
                    <span>NYC Service Tax (8.875%)</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(confirmedBooking.payment.taxCents)}
                    </span>
                  </div>
                  {confirmedBooking.payment.tipCents > 0 && (
                    <div className="flex items-center justify-between text-xs text-[#57544F]">
                      <span>Stylist Gratuity</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(confirmedBooking.payment.tipCents)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="border-t border-[#E4E1DC] pt-4 space-y-1.5 text-sm">
                  <div className="flex items-center justify-between font-semibold text-[#141413]">
                    <span>
                      Paid Online ({confirmedBooking.payment.cardBrand} ····{' '}
                      {confirmedBooking.payment.cardLast4})
                    </span>
                    <span className="font-mono tabular-nums text-[#182C25]">
                      {formatCurrency(confirmedBooking.payment.amountPaidCents)}
                    </span>
                  </div>
                  {confirmedBooking.payment.balanceAtSalonCents > 0 && (
                    <div className="flex items-center justify-between text-xs text-[#57544F]">
                      <span>Remaining Balance Due at Salon</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(confirmedBooking.payment.balanceAtSalonCents)}
                      </span>
                    </div>
                  )}
                  <p className="text-[11px] font-mono text-[#57544F] pt-2">
                    Transaction ID: {confirmedBooking.payment.transactionId}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-2.5 px-4 bg-white border border-[#E4E1DC] hover:border-[#182C25] text-[#141413] text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onInspectReservation(confirmedBooking);
                    handleResetAndClose();
                  }}
                  className="py-2.5 px-4 bg-[#182C25] hover:bg-[#11201B] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  View in Reservations
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {step !== 'confirmed' && (
          <div className="px-6 py-4 bg-white border-t border-[#E4E1DC] space-y-3">
            <div className="flex items-center justify-between text-xs text-[#57544F]">
              <span>
                {selectedServicesList.length}{' '}
                {selectedServicesList.length === 1 ? 'service' : 'services'} ·{' '}
                <span className="font-mono tabular-nums">
                  {activeBreakdown.totalDurationMin} min
                </span>
              </span>
              <span className="font-mono tabular-nums">
                Est. Total {formatCurrency(activeBreakdown.totalCents)} (Due Now{' '}
                <strong className="text-[#141413]">
                  {formatCurrency(activeBreakdown.amountDueNowCents)}
                </strong>
                )
              </span>
            </div>

            <div className="flex items-center gap-3">
              {step !== 'services' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setErrorMsg('');
                    if (step === 'schedule') setStep('services');
                    else if (step === 'details') setStep('schedule');
                    else if (step === 'payment') setStep('details');
                  }}
                  className="py-3 px-4 border border-[#E4E1DC] hover:border-[#182C25] text-[#141413] text-sm font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              )}

              {step === 'services' && (
                <button
                  type="button"
                  disabled={selectedServiceIds.length === 0}
                  onClick={() => {
                    setErrorMsg('');
                    setStep('schedule');
                  }}
                  className="flex-1 py-3 px-5 bg-[#182C25] hover:bg-[#11201B] disabled:bg-[#C8C3BA] text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Select Date & Time</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {step === 'schedule' && (
                <button
                  type="button"
                  disabled={!selectedTimeSlot}
                  onClick={() => {
                    setErrorMsg('');
                    setStep('details');
                  }}
                  className="flex-1 py-3 px-5 bg-[#182C25] hover:bg-[#11201B] disabled:bg-[#C8C3BA] text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Guest Details</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {step === 'details' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleProceedToPayment}
                  className="flex-1 py-3 px-5 bg-[#182C25] hover:bg-[#11201B] disabled:bg-[#C8C3BA] text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {submitting ? 'Preparing Checkout...' : 'Continue to Payment'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {step === 'payment' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmPayment}
                  className="flex-1 py-3 px-5 bg-[#182C25] hover:bg-[#11201B] disabled:bg-[#57544F] text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {submitting
                      ? authStage || 'Authorizing...'
                      : `Pay ${formatCurrency(activeBreakdown.amountDueNowCents)} & Confirm`}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
