import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  BookingRecord,
  PaymentMethodType,
  PaymentMode,
  PriceBreakdown,
  SALON_SERVICES,
  STYLISTS,
  TIME_SLOTS,
  computePriceBreakdown,
} from './src/shared/catalog';

dotenv.config();

interface PendingIntent {
  intentId: string;
  provider: 'stripe' | 'maison_gateway';
  clientSecret?: string;
  serviceIds: string[];
  stylistId: string;
  date: string;
  timeSlot: string;
  paymentMode: PaymentMode;
  breakdown: PriceBreakdown;
  createdAtMs: number;
  expiresAtMs: number;
  consumed: boolean;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const BOOKINGS_FILE = path.resolve(DATA_DIR, 'bookings.json');

// Verify path confinement inside DATA_DIR
if (!BOOKINGS_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid bookings storage path');
}

const pendingIntents = new Map<string, PendingIntent>();

function formatDateYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createInitialSeedBookings(): BookingRecord[] {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const dayAfter = new Date(today);
  dayAfter.setDate(today.getDate() + 2);

  return [
    {
      reference: 'MS-2026-8412',
      status: 'confirmed',
      createdAt: today.toISOString(),
      date: formatDateYMD(tomorrow),
      timeSlot: '11:45',
      stylistId: 'stylist-elena',
      stylistName: 'Elena Vance',
      services: [
        {
          id: 'svc-arch-cut',
          name: 'Architectural Precision Cut',
          durationMin: 75,
          priceCents: 16500,
        },
      ],
      client: {
        fullName: 'Camille Laurent',
        email: 'demo@maisonsora.com',
        phone: '+1 (212) 555-0194',
        notes: 'Prefer subtle collarbone layering with dry-cut finish.',
      },
      payment: {
        mode: 'deposit',
        subtotalCents: 16500,
        taxCents: 1464,
        tipCents: 0,
        totalCents: 17964,
        amountPaidCents: 4491,
        balanceAtSalonCents: 13473,
        currency: 'USD',
        method: 'card',
        cardBrand: 'Visa',
        cardLast4: '4242',
        transactionId: 'txn_ms_demo8412a',
        gatewayProvider: 'maison_gateway',
        paidAt: today.toISOString(),
      },
    },
    {
      reference: 'MS-2026-3910',
      status: 'confirmed',
      createdAt: today.toISOString(),
      date: formatDateYMD(tomorrow),
      timeSlot: '14:30',
      stylistId: 'stylist-kenji',
      stylistName: 'Kenji Takahashi',
      services: [
        {
          id: 'svc-lived-balayage',
          name: 'Dimensional Lived-In Balayage',
          durationMin: 165,
          priceCents: 32000,
        },
      ],
      client: {
        fullName: 'Sora Takahashi',
        email: 'sora.client@maisonsora.com',
        phone: '+1 (917) 555-0148',
        notes: 'Cool neutral espresso ribbons.',
      },
      payment: {
        mode: 'full',
        subtotalCents: 32000,
        taxCents: 2840,
        tipCents: 5760,
        totalCents: 40600,
        amountPaidCents: 40600,
        balanceAtSalonCents: 0,
        currency: 'USD',
        method: 'express_wallet',
        cardBrand: 'Apple Pay',
        cardLast4: '8821',
        transactionId: 'txn_ms_demo3910b',
        gatewayProvider: 'maison_gateway',
        paidAt: today.toISOString(),
      },
    },
    {
      reference: 'MS-2026-6104',
      status: 'confirmed',
      createdAt: today.toISOString(),
      date: formatDateYMD(dayAfter),
      timeSlot: '10:30',
      stylistId: 'stylist-claire',
      stylistName: 'Claire Moreau',
      services: [
        {
          id: 'svc-japanese-headspa',
          name: 'Kyoto Botanical Head Spa Ritual',
          durationMin: 90,
          priceCents: 21000,
        },
      ],
      client: {
        fullName: 'Naomi Chen',
        email: 'naomi.chen@maisonsora.com',
        phone: '+1 (646) 555-0177',
        notes: 'Sensitive scalp, prefer fragrance-minimal hinoki mist.',
      },
      payment: {
        mode: 'deposit',
        subtotalCents: 21000,
        taxCents: 1864,
        tipCents: 0,
        totalCents: 22864,
        amountPaidCents: 5716,
        balanceAtSalonCents: 17148,
        currency: 'USD',
        method: 'card',
        cardBrand: 'Mastercard',
        cardLast4: '5519',
        transactionId: 'txn_ms_demo6104c',
        gatewayProvider: 'maison_gateway',
        paidAt: today.toISOString(),
      },
    },
  ];
}

function loadBookings(): BookingRecord[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(BOOKINGS_FILE)) {
      const seed = createInitialSeedBookings();
      saveBookings(seed);
      return seed;
    }
    const raw = fs.readFileSync(BOOKINGS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fallback to fresh seed if file is corrupted
  }
  const seed = createInitialSeedBookings();
  saveBookings(seed);
  return seed;
}

function saveBookings(bookings: BookingRecord[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `bookings.${crypto.randomBytes(6).toString('hex')}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(bookings, null, 2), 'utf-8');
  fs.renameSync(tmpPath, BOOKINGS_FILE);
}

let bookingsStore: BookingRecord[] = loadBookings();

function isValidDateString(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime());
}

function isValidEmail(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length >= 5 &&
    value.trim().length <= 160 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  );
}

function isSlotAvailable(date: string, timeSlot: string, stylistId: string): boolean {
  return !bookingsStore.some(
    (b) =>
      b.status === 'confirmed' &&
      b.date === date &&
      b.timeSlot === timeSlot &&
      b.stylistId === stylistId
  );
}

function sanitizeCardLast4(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value.replace(/\D/g, '');
  if (cleaned.length !== 4) return undefined;
  return cleaned;
}

function generateBookingReference(): string {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(2).toString('hex').toUpperCase();
  const candidate = `MS-${year}-${code}`;
  if (bookingsStore.some((b) => b.reference === candidate)) {
    return generateBookingReference();
  }
  return candidate;
}

async function createStripeIntentIfConfigured(
  amountCents: number,
  referenceMeta: Record<string, string>
): Promise<{ intentId: string; clientSecret: string } | null> {
  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    return null;
  }

  const body = new URLSearchParams();
  body.set('amount', String(amountCents));
  body.set('currency', 'usd');
  body.set('automatic_payment_methods[enabled]', 'true');
  for (const [k, v] of Object.entries(referenceMeta)) {
    body.set(`metadata[${k}]`, v.slice(0, 200));
  }

  const response = await fetch('https://api.stripe.com/v1/payment_intents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new Error('Payment gateway rejected intent initialization');
  }

  const data = (await response.json()) as { id?: string; client_secret?: string };
  if (!data.id || !data.client_secret) {
    throw new Error('Malformed gateway intent response');
  }
  return { intentId: data.id, clientSecret: data.client_secret };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/catalog', (_req, res) => {
    res.json({
      services: SALON_SERVICES,
      stylists: STYLISTS,
      timeSlots: TIME_SLOTS,
      gatewayMode: process.env.STRIPE_SECRET_KEY ? 'stripe' : 'maison_gateway',
    });
  });

  app.get('/api/availability', (req, res) => {
    const { date, stylistId } = req.query;
    if (!isValidDateString(date)) {
      res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
      return;
    }

    const stylist =
      typeof stylistId === 'string'
        ? STYLISTS.find((s) => s.id === stylistId)
        : undefined;

    if (typeof stylistId === 'string' && stylistId !== 'any' && !stylist) {
      res.status(400).json({ error: 'Unknown stylist identifier.' });
      return;
    }

    const slots = TIME_SLOTS.map((slot) => {
      if (stylist) {
        return {
          timeSlot: slot,
          available: isSlotAvailable(date, slot, stylist.id),
          availableStylistIds: isSlotAvailable(date, slot, stylist.id) ? [stylist.id] : [],
        };
      }
      const freeStylists = STYLISTS.filter((s) => isSlotAvailable(date, slot, s.id)).map(
        (s) => s.id
      );
      return {
        timeSlot: slot,
        available: freeStylists.length > 0,
        availableStylistIds: freeStylists,
      };
    });

    res.json({ date, slots });
  });

  app.post('/api/payments/create-intent', async (req, res) => {
    try {
      const { serviceIds, stylistId, date, timeSlot, paymentMode, tipCents } = req.body ?? {};

      if (!Array.isArray(serviceIds) || serviceIds.length === 0 || serviceIds.length > 6) {
        res.status(400).json({ error: 'Select between 1 and 6 salon services.' });
        return;
      }
      const cleanServiceIds = Array.from(
        new Set(serviceIds.filter((id): id is string => typeof id === 'string'))
      );
      const validServices = SALON_SERVICES.filter((s) => cleanServiceIds.includes(s.id));
      if (validServices.length !== cleanServiceIds.length || validServices.length === 0) {
        res.status(400).json({ error: 'One or more selected services are invalid.' });
        return;
      }

      if (!isValidDateString(date)) {
        res.status(400).json({ error: 'Please select a valid appointment date.' });
        return;
      }
      if (
        typeof timeSlot !== 'string' ||
        !(TIME_SLOTS as readonly string[]).includes(timeSlot)
      ) {
        res.status(400).json({ error: 'Please select a valid appointment time slot.' });
        return;
      }

      const resolvedStylist =
        stylistId === 'any'
          ? STYLISTS.find((s) => isSlotAvailable(date, timeSlot, s.id))
          : STYLISTS.find((s) => s.id === stylistId);

      if (!resolvedStylist) {
        res.status(409).json({
          error: 'No master stylist is available for the chosen date and time slot.',
        });
        return;
      }

      if (!isSlotAvailable(date, timeSlot, resolvedStylist.id)) {
        res.status(409).json({
          error: `${resolvedStylist.name} is already booked at ${timeSlot} on ${date}. Please choose another slot.`,
        });
        return;
      }

      const mode: PaymentMode = paymentMode === 'full' ? 'full' : 'deposit';
      const parsedTip =
        typeof tipCents === 'number' && Number.isFinite(tipCents)
          ? Math.min(Math.max(0, Math.round(tipCents)), 100000)
          : 0;

      const breakdown = computePriceBreakdown(cleanServiceIds, mode, parsedTip);
      if (breakdown.amountDueNowCents <= 0) {
        res.status(400).json({ error: 'Calculated payment total must be positive.' });
        return;
      }

      // Prune expired intents occasionally
      const now = Date.now();
      for (const [key, item] of pendingIntents.entries()) {
        if (item.expiresAtMs < now || item.consumed) {
          pendingIntents.delete(key);
        }
      }

      let intentId = `pi_ms_${crypto.randomBytes(12).toString('hex')}`;
      let provider: 'stripe' | 'maison_gateway' = 'maison_gateway';
      let clientSecret: string | undefined;

      const stripeIntent = await createStripeIntentIfConfigured(
        breakdown.amountDueNowCents,
        {
          stylistId: resolvedStylist.id,
          date,
          timeSlot,
          serviceIds: cleanServiceIds.join(','),
        }
      );

      if (stripeIntent) {
        intentId = stripeIntent.intentId;
        clientSecret = stripeIntent.clientSecret;
        provider = 'stripe';
      }

      const pending: PendingIntent = {
        intentId,
        provider,
        clientSecret,
        serviceIds: cleanServiceIds,
        stylistId: resolvedStylist.id,
        date,
        timeSlot,
        paymentMode: mode,
        breakdown,
        createdAtMs: now,
        expiresAtMs: now + 15 * 60 * 1000,
        consumed: false,
      };

      pendingIntents.set(intentId, pending);

      res.json({
        intentId,
        provider,
        clientSecret,
        assignedStylistId: resolvedStylist.id,
        assignedStylistName: resolvedStylist.name,
        breakdown,
        expiresAt: new Date(pending.expiresAtMs).toISOString(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to initialize payment';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/payments/confirm', (req, res) => {
    const { intentId, client, paymentMethod } = req.body ?? {};

    if (typeof intentId !== 'string' || !intentId) {
      res.status(400).json({ error: 'Missing payment intent identifier.' });
      return;
    }

    const intent = pendingIntents.get(intentId);
    if (!intent) {
      res.status(404).json({ error: 'Payment session expired or not found. Please retry.' });
      return;
    }

    if (intent.consumed) {
      res.status(409).json({ error: 'This payment session has already been completed.' });
      return;
    }

    if (Date.now() > intent.expiresAtMs) {
      pendingIntents.delete(intentId);
      res.status(410).json({ error: 'Payment session timed out. Please re-confirm your slot.' });
      return;
    }

    // Validate client fields
    const fullName = typeof client?.fullName === 'string' ? client.fullName.trim() : '';
    const email = typeof client?.email === 'string' ? client.email.trim().toLowerCase() : '';
    const phone = typeof client?.phone === 'string' ? client.phone.trim() : '';
    const notes = typeof client?.notes === 'string' ? client.notes.trim().slice(0, 400) : '';

    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: 'Please provide your full name (2–100 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address for your receipt.' });
      return;
    }
    if (phone.length < 7 || phone.length > 30) {
      res.status(400).json({ error: 'Please provide a valid mobile phone number.' });
      return;
    }

    // Validate tokenized payment method (never raw card PAN/CVC)
    const method: PaymentMethodType =
      paymentMethod?.method === 'express_wallet' ? 'express_wallet' : 'card';
    const cardLast4 =
      method === 'card'
        ? sanitizeCardLast4(paymentMethod?.cardLast4)
        : sanitizeCardLast4(paymentMethod?.cardLast4) ?? '8840';

    if (method === 'card' && !cardLast4) {
      res.status(400).json({ error: 'Invalid tokenized card metadata.' });
      return;
    }

    const allowedBrands = ['Visa', 'Mastercard', 'Amex', 'Discover', 'Apple Pay', 'Card'];
    const rawBrand = typeof paymentMethod?.cardBrand === 'string' ? paymentMethod.cardBrand : '';
    const cardBrand = allowedBrands.includes(rawBrand)
      ? rawBrand
      : method === 'express_wallet'
        ? 'Apple Pay'
        : 'Card';

    // Re-verify slot atomically right before committing
    if (!isSlotAvailable(intent.date, intent.timeSlot, intent.stylistId)) {
      res.status(409).json({
        error: 'This time slot was just reserved by another guest. No charge was captured.',
      });
      return;
    }

    const stylist = STYLISTS.find((s) => s.id === intent.stylistId);
    if (!stylist) {
      res.status(400).json({ error: 'Stylist record not found.' });
      return;
    }

    const matchedServices = SALON_SERVICES.filter((s) => intent.serviceIds.includes(s.id)).map(
      (s) => ({
        id: s.id,
        name: s.name,
        durationMin: s.durationMin,
        priceCents: s.priceCents,
      })
    );

    const nowIso = new Date().toISOString();
    const booking: BookingRecord = {
      reference: generateBookingReference(),
      status: 'confirmed',
      createdAt: nowIso,
      date: intent.date,
      timeSlot: intent.timeSlot,
      stylistId: stylist.id,
      stylistName: stylist.name,
      services: matchedServices,
      client: {
        fullName,
        email,
        phone,
        notes,
      },
      payment: {
        mode: intent.paymentMode,
        subtotalCents: intent.breakdown.subtotalCents,
        taxCents: intent.breakdown.taxCents,
        tipCents: intent.breakdown.tipCents,
        totalCents: intent.breakdown.totalCents,
        amountPaidCents: intent.breakdown.amountDueNowCents,
        balanceAtSalonCents: intent.breakdown.balanceAtSalonCents,
        currency: 'USD',
        method,
        cardBrand,
        cardLast4,
        transactionId: `txn_${crypto.randomBytes(10).toString('hex')}`,
        gatewayProvider: intent.provider,
        paidAt: nowIso,
      },
    };

    intent.consumed = true;
    bookingsStore = [booking, ...bookingsStore];
    saveBookings(bookingsStore);

    res.status(201).json({ booking });
  });

  app.get('/api/bookings/lookup', (req, res) => {
    const reference =
      typeof req.query.reference === 'string' ? req.query.reference.trim().toUpperCase() : '';
    const email =
      typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';

    if (!/^MS-\d{4}-[A-Z0-9]{4}$/.test(reference)) {
      res.status(400).json({ error: 'Enter a valid booking reference (e.g. MS-2026-8412).' });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Enter the email address used during checkout.' });
      return;
    }

    const found = bookingsStore.find(
      (b) => b.reference === reference && b.client.email.toLowerCase() === email
    );

    if (!found) {
      res.status(404).json({ error: 'No reservation matched that reference and email.' });
      return;
    }

    res.json({ booking: found });
  });

  app.post('/api/bookings/:reference/cancel', (req, res) => {
    const reference = req.params.reference?.trim().toUpperCase() ?? '';
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!/^MS-\d{4}-[A-Z0-9]{4}$/.test(reference) || !isValidEmail(email)) {
      res.status(400).json({ error: 'Valid booking reference and email are required.' });
      return;
    }

    const idx = bookingsStore.findIndex(
      (b) => b.reference === reference && b.client.email.toLowerCase() === email
    );

    if (idx === -1) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }

    if (bookingsStore[idx].status === 'cancelled') {
      res.status(409).json({ error: 'This reservation has already been cancelled.' });
      return;
    }

    const updated: BookingRecord = {
      ...bookingsStore[idx],
      status: 'cancelled',
      payment: {
        ...bookingsStore[idx].payment,
        refundedAt: new Date().toISOString(),
      },
    };

    bookingsStore[idx] = updated;
    saveBookings(bookingsStore);

    res.json({ booking: updated });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maison Sora server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Maison Sora server:', err);
  process.exit(1);
});
