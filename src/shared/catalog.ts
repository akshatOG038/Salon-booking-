export type ServiceCategory = 'cut' | 'color' | 'ritual' | 'editorial';

export interface SalonService {
  id: string;
  name: string;
  category: ServiceCategory;
  categoryLabel: string;
  durationMin: number;
  priceCents: number;
  tier: string;
  summary: string;
  inclusions: string[];
}

export type ImageAssetKey =
  | 'hero'
  | 'elena'
  | 'kenji'
  | 'claire'
  | 'editorial_cut'
  | 'gloss_color';

export interface PortfolioPiece {
  id: string;
  title: string;
  technique: string;
  formulaNote: string;
  durationLabel: string;
  year: string;
  imageKey: ImageAssetKey;
}

export interface Stylist {
  id: string;
  name: string;
  role: string;
  yearsExperience: number;
  location: string;
  bio: string;
  specialties: string[];
  signatureTechnique: string;
  imageKey: ImageAssetKey;
  portfolio: PortfolioPiece[];
}

export type PaymentMode = 'deposit' | 'full';
export type PaymentMethodType = 'card' | 'express_wallet';

export interface PriceBreakdown {
  subtotalCents: number;
  taxCents: number;
  tipCents: number;
  totalCents: number;
  amountDueNowCents: number;
  balanceAtSalonCents: number;
  totalDurationMin: number;
}

export interface BookingRecord {
  reference: string;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
  date: string;
  timeSlot: string;
  stylistId: string;
  stylistName: string;
  services: Array<{
    id: string;
    name: string;
    durationMin: number;
    priceCents: number;
  }>;
  client: {
    fullName: string;
    email: string;
    phone: string;
    notes: string;
  };
  payment: {
    mode: PaymentMode;
    subtotalCents: number;
    taxCents: number;
    tipCents: number;
    totalCents: number;
    amountPaidCents: number;
    balanceAtSalonCents: number;
    currency: 'USD';
    method: PaymentMethodType;
    cardBrand?: string;
    cardLast4?: string;
    transactionId: string;
    gatewayProvider: 'stripe' | 'maison_gateway';
    paidAt: string;
    refundedAt?: string;
  };
}

export const TIME_SLOTS = [
  '09:30',
  '10:30',
  '11:45',
  '13:15',
  '14:30',
  '15:45',
  '17:00',
  '18:15',
] as const;

export const SALON_SERVICES: SalonService[] = [
  {
    id: 'svc-arch-cut',
    name: 'Architectural Precision Cut',
    category: 'cut',
    categoryLabel: 'Cut & Styling',
    durationMin: 75,
    priceCents: 16500,
    tier: 'Master Tier',
    summary:
      'Bespoke dry-and-wet structural shaping tailored to bone structure, natural fall, and effortless grow-out.',
    inclusions: [
      'Diagnostic hair & texture consultation',
      'Botanical cleansing & pressure-point rinse',
      'Signature round-brush or diffused finish',
    ],
  },
  {
    id: 'svc-french-bob',
    name: 'Sculpted Bob & Fringe Tailoring',
    category: 'cut',
    categoryLabel: 'Cut & Styling',
    durationMin: 60,
    priceCents: 14500,
    tier: 'Senior Tier',
    summary:
      'Razor-clean jawline or collarbone framing with micro-point detailing for natural movement without heavy styling.',
    inclusions: [
      'Face-proportion framing mapping',
      'Silk-protein hydration veil',
      'Complimentary 4-week fringe refinement',
    ],
  },
  {
    id: 'svc-blowout-finish',
    name: 'Silk Blowout & Editorial Wave',
    category: 'cut',
    categoryLabel: 'Cut & Styling',
    durationMin: 50,
    priceCents: 9500,
    tier: 'Atelier Signature',
    summary:
      'Long-wear tension blowout finished with camellia gloss and sculptural waves built to hold across 72 hours.',
    inclusions: [
      'Thermal defense misting',
      'Tension brush smoothing',
      'Camellia shine finish',
    ],
  },
  {
    id: 'svc-lived-balayage',
    name: 'Dimensional Lived-In Balayage',
    category: 'color',
    categoryLabel: 'Color & Gloss',
    durationMin: 165,
    priceCents: 32000,
    tier: 'Master Colorist',
    summary:
      'Hand-painted seamless ribbon illumination with root-melt transition and bond-building botanical protection.',
    inclusions: [
      'Custom dual-tone root shadow & gloss',
      'Bond-repair lipid treatment',
      'Blowout & tone-check under daylight',
    ],
  },
  {
    id: 'svc-botanical-gloss',
    name: 'Ammonia-Free Mirror Gloss & Tone',
    category: 'color',
    categoryLabel: 'Color & Gloss',
    durationMin: 75,
    priceCents: 15500,
    tier: 'Color Specialist',
    summary:
      'Translucent demi-permanent glaze that neutralizes brassiness, seals the cuticle, and restores mirror reflectivity.',
    inclusions: [
      'pH-balanced acidic glaze formulation',
      'Cuticle-sealing cool mist rinse',
      'Signature blowout',
    ],
  },
  {
    id: 'svc-full-tint',
    name: 'Single-Process Botanical Color',
    category: 'color',
    categoryLabel: 'Color & Gloss',
    durationMin: 105,
    priceCents: 18500,
    tier: 'Color Specialist',
    summary:
      'Rich, multidimensional root-to-end coverage formulated with certified organic plant oils for luminous depth.',
    inclusions: [
      'Custom pigment blending',
      'Scalp barrier balm protection',
      'Post-color moisture lock',
    ],
  },
  {
    id: 'svc-japanese-headspa',
    name: 'Kyoto Botanical Head Spa Ritual',
    category: 'ritual',
    categoryLabel: 'Scalp Rituals',
    durationMin: 90,
    priceCents: 21000,
    tier: 'Sanctuary Suite',
    summary:
      'Microscopic scalp analysis followed by warm hinoki steam, enzymatic exfoliation, meridian massage, and hydration mist.',
    inclusions: [
      '200x digital follicle assessment',
      'Hinoki steam & herbal clay detox',
      '25-minute neck, shoulder & cranial release',
    ],
  },
  {
    id: 'svc-keratin-infusion',
    name: 'Cashmere Lipid Repair Infusion',
    category: 'ritual',
    categoryLabel: 'Scalp Rituals',
    durationMin: 60,
    priceCents: 14000,
    tier: 'Treatment Room',
    summary:
      'Ultrasonic cold-iron amino acid infusion designed to restore elasticity and silkiness to color-treated strands.',
    inclusions: [
      'Ultrasonic micro-mist penetration',
      'Ceramide & amino sealing mask',
      'Sleek finish',
    ],
  },
  {
    id: 'svc-bridal-atelier',
    name: 'Editorial & Bridal Atelier Session',
    category: 'editorial',
    categoryLabel: 'Editorial & Bridal',
    durationMin: 120,
    priceCents: 28000,
    tier: 'Creative Director',
    summary:
      'Private-suite architectural chignon, modern Hollywood wave, or veil placement engineered for photography and all-day hold.',
    inclusions: [
      'Reference moodboard & veil pinning',
      'Custom extension & accessory blending',
      'Touch-up kit included',
    ],
  },
];

export const STYLISTS: Stylist[] = [
  {
    id: 'stylist-elena',
    name: 'Elena Vance',
    role: 'Creative Director',
    yearsExperience: 14,
    location: 'SoHo Flagship',
    bio: 'Former Paris Fashion Week lead cutter specializing in architectural bobs, dry-cutting geometry, and effortless movement.',
    specialties: ['Architectural Bobs', 'Dry-Cut Geometry', 'Editorial Styling'],
    signatureTechnique: 'Micro-Point Dry Sculpting',
    imageKey: 'elena',
    portfolio: [
      {
        id: 'port-elena-1',
        title: 'The Glass French Bob',
        technique: 'Single-length razor tension cut with subtle interior graduation',
        formulaNote: 'Finished with camellia lipid serum and cool-air beveling',
        durationLabel: '75 min',
        year: '2026',
        imageKey: 'editorial_cut',
      },
      {
        id: 'port-elena-2',
        title: 'SoHo Runway Chignon',
        technique: 'Clean center-part structural knot with matte silk tension',
        formulaNote: 'Weightless botanical lacquer for touchable 12-hour hold',
        durationLabel: '90 min',
        year: '2026',
        imageKey: 'elena',
      },
      {
        id: 'port-elena-3',
        title: 'Travertine Studio Atmosphere',
        technique: 'Private architectural styling chair consultation process',
        formulaNote: 'Natural northern daylight evaluation prior to wet work',
        durationLabel: '60 min',
        year: '2025',
        imageKey: 'hero',
      },
    ],
  },
  {
    id: 'stylist-kenji',
    name: 'Kenji Takahashi',
    role: 'Master Colorist',
    yearsExperience: 16,
    location: 'SoHo Flagship',
    bio: 'Renowned for hyper-natural dimensional brunettes, sunlit honey ribbons, and ammonia-free mirror gloss formulations.',
    specialties: ['Dimensional Balayage', 'Mirror Glossing', 'Corrective Color'],
    signatureTechnique: 'Silk-Ribbon Open-Air Painting',
    imageKey: 'kenji',
    portfolio: [
      {
        id: 'port-kenji-1',
        title: 'Honey-Chestnut Illumination',
        technique: 'Open-air micro-ribbons with acidic pearl glaze',
        formulaNote: '7N root smudge + 9G/9V luminous honey veil',
        durationLabel: '165 min',
        year: '2026',
        imageKey: 'gloss_color',
      },
      {
        id: 'port-kenji-2',
        title: 'Espresso Mirror Glaze',
        technique: 'Zero-lift demi-permanent cuticle sealing treatment',
        formulaNote: '4NB + botanical ceramide complex under cool steam',
        durationLabel: '75 min',
        year: '2026',
        imageKey: 'editorial_cut',
      },
      {
        id: 'port-kenji-3',
        title: 'Colorist Studio Craft',
        technique: 'Custom daylight pigment calibration in SoHo atelier',
        formulaNote: 'Plant-derived lipid base with zero harsh ammonia',
        durationLabel: '105 min',
        year: '2025',
        imageKey: 'kenji',
      },
    ],
  },
  {
    id: 'stylist-claire',
    name: 'Claire Moreau',
    role: 'Head Spa & Texture Lead',
    yearsExperience: 10,
    location: 'SoHo Flagship',
    bio: 'Trained in Kyoto scalp physiology and Paris texture artistry, uniting holistic follicle therapy with soft, touchable waves.',
    specialties: ['Kyoto Head Spa', 'Lipid Repair', 'Natural Wave Shaping'],
    signatureTechnique: 'Hinoki Steam Meridian Therapy',
    imageKey: 'claire',
    portfolio: [
      {
        id: 'port-claire-1',
        title: 'Botanical Follicle Reset',
        technique: '200x microscopic assessment + hinoki vapor detoxification',
        formulaNote: 'Cold-pressed rosemary, yuzu peel & amino clay emulsion',
        durationLabel: '90 min',
        year: '2026',
        imageKey: 'claire',
      },
      {
        id: 'port-claire-2',
        title: 'Cashmere Wave Recovery',
        technique: 'Ultrasonic cold-iron lipid infusion & diffused finishing',
        formulaNote: 'Silicone-free hydrolyzed oat & camellia nectar',
        durationLabel: '60 min',
        year: '2026',
        imageKey: 'gloss_color',
      },
      {
        id: 'port-claire-3',
        title: 'Sanctuary Stone Suite',
        technique: 'Quiet sensory wash ritual in acoustic-buffered alcove',
        formulaNote: 'Filtered soft mineral water at calibrated 38°C',
        durationLabel: '90 min',
        year: '2025',
        imageKey: 'hero',
      },
    ],
  },
];

export const TAX_RATE = 0.08875; // NYC 8.875% service tax
export const DEPOSIT_RATE = 0.25; // 25% reservation deposit

export function computePriceBreakdown(
  serviceIds: string[],
  paymentMode: PaymentMode,
  tipCents: number
): PriceBreakdown {
  const matched = SALON_SERVICES.filter((s) => serviceIds.includes(s.id));
  const subtotalCents = matched.reduce((sum, s) => sum + s.priceCents, 0);
  const totalDurationMin = matched.reduce((sum, s) => sum + s.durationMin, 0);
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const safeTipCents = Math.max(0, Math.round(tipCents));
  const totalCents = subtotalCents + taxCents + safeTipCents;

  const amountDueNowCents =
    paymentMode === 'deposit'
      ? Math.round((subtotalCents + taxCents) * DEPOSIT_RATE)
      : totalCents;

  const balanceAtSalonCents = Math.max(0, totalCents - amountDueNowCents);

  return {
    subtotalCents,
    taxCents,
    tipCents: safeTipCents,
    totalCents,
    amountDueNowCents,
    balanceAtSalonCents,
    totalDurationMin,
  };
}

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
