import { useState } from 'react';
import { ArrowRight, Check, Plus } from 'lucide-react';
import { BookingDrawer } from './components/BookingDrawer';
import { Header } from './components/Header';
import { ReservationLookup } from './components/ReservationLookup';
import { ResilientImage } from './components/ResilientImage';
import { StylistPortfolioModal } from './components/StylistPortfolioModal';
import { ASSET_URLS } from './data/assets';
import {
  BookingRecord,
  SALON_SERVICES,
  STYLISTS,
  ServiceCategory,
  Stylist,
  formatCurrency,
} from './shared/catalog';

type CategoryFilter = 'all' | ServiceCategory;

const CATEGORY_TABS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All Services' },
  { id: 'cut', label: 'Cut & Styling' },
  { id: 'color', label: 'Color & Gloss' },
  { id: 'ritual', label: 'Scalp Rituals' },
  { id: 'editorial', label: 'Editorial & Bridal' },
];

export default function App() {
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([
    'svc-arch-cut',
  ]);
  const [selectedStylistId, setSelectedStylistId] = useState<string>('any');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [portfolioStylist, setPortfolioStylist] = useState<Stylist | null>(null);
  const [latestBooking, setLatestBooking] = useState<BookingRecord | null>(null);

  const filteredServices =
    activeCategory === 'all'
      ? SALON_SERVICES
      : SALON_SERVICES.filter((s) => s.category === activeCategory);

  const toggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleBookSpecificService = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev : [...prev, serviceId]
    );
    setDrawerOpen(true);
  };

  const handleBookStylist = (stylistId: string) => {
    setSelectedStylistId(stylistId);
    setDrawerOpen(true);
  };

  const handleBookLook = (serviceId: string, stylistId: string) => {
    setSelectedServiceIds([serviceId]);
    setSelectedStylistId(stylistId);
    setDrawerOpen(true);
  };

  const handleInspectReservation = (booking: BookingRecord) => {
    setLatestBooking(booking);
    const el = document.getElementById('reservations');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8F7F5] text-[#141413]">
      <Header
        queuedCount={selectedServiceIds.length}
        onOpenBooking={() => setDrawerOpen(true)}
      />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="max-w-[1200px] mx-auto px-6 pt-12 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between py-2">
              <div className="space-y-6">
                <p className="text-xs font-medium text-[#57544F] tracking-wide">
                  SoHo Flagship · 142 Mercer Street · New York
                </p>
                <h1 className="font-serif text-[clamp(2.5rem,4.2vw,3.75rem)] leading-[1.05] font-semibold tracking-tight text-[#141413] [text-wrap:balance]">
                  Architectural hair craft and botanical scalp care
                </h1>
                <p className="text-base text-[#57544F] leading-relaxed max-w-[44ch]">
                  Private northern-lit styling chairs, precision dry cutting, and
                  ammonia-free dimensional color booked online with instant deposit or
                  full-session checkout.
                </p>
              </div>

              <div className="pt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="px-6 py-3.5 bg-[#182C25] hover:bg-[#11201B] text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Book Appointment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#services"
                  className="px-4 py-3 text-sm font-medium text-[#141413] hover:text-[#182C25] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Service Menu
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="h-[340px] sm:h-[420px] lg:h-full lg:min-h-[460px] w-full overflow-hidden rounded-xl border border-[#E4E1DC] bg-[#EFECE8]">
                <ResilientImage
                  src={ASSET_URLS.hero}
                  alt="Maison Sora SoHo salon interior featuring travertine stone styling stations and northern daylight"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Studio Strip Below Split */}
          <div className="mt-12 pt-8 border-t border-[#E4E1DC] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
                03
              </p>
              <p className="text-xs text-[#57544F] mt-1">
                Principal Artists & Colorists
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
                50–165 min
              </p>
              <p className="text-xs text-[#57544F] mt-1">
                Unrushed Private Appointments
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
                25%
              </p>
              <p className="text-xs text-[#57544F] mt-1">
                Refundable Online Deposit Option
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
                100%
              </p>
              <p className="text-xs text-[#57544F] mt-1">
                Ammonia-Free Botanical Formulations
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 1: SERVICE MENU */}
        <section
          id="services"
          className="py-20 border-t border-[#E4E1DC] bg-white"
        >
          <div className="max-w-[1200px] mx-auto px-6 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-medium text-[#57544F] tracking-wide">
                  Curated Menu
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#141413] [text-wrap:balance]">
                  Services & Botanical Rituals
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Service categories"
                className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE8] rounded-lg"
              >
                {CATEGORY_TABS.map((tab) => {
                  const active = activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setActiveCategory(tab.id)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#141413] shadow-xs'
                          : 'text-[#57544F] hover:text-[#141413]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredServices.map((service) => {
                const isSelected = selectedServiceIds.includes(service.id);
                return (
                  <article
                    key={service.id}
                    className={`p-6 rounded-xl border flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'bg-[#F8F7F5] border-[#182C25]'
                        : 'bg-[#F8F7F5]/60 border-[#E4E1DC] hover:border-[#B8B2A8]'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3 text-xs text-[#57544F]">
                        <span>
                          {service.categoryLabel} · {service.tier}
                        </span>
                        <span className="font-mono tabular-nums">
                          {service.durationMin} min
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="font-serif text-2xl font-semibold text-[#141413] leading-snug">
                          {service.name}
                        </h3>
                        <span className="font-mono text-base font-semibold text-[#141413] tabular-nums shrink-0">
                          {formatCurrency(service.priceCents)}
                        </span>
                      </div>

                      <p className="text-sm text-[#57544F] leading-relaxed">
                        {service.summary}
                      </p>

                      <ul className="pt-2 border-t border-[#E4E1DC] space-y-1.5 text-xs text-[#57544F]">
                        {service.inclusions.map((inc) => (
                          <li key={inc}>{inc}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-6 mt-6 border-t border-[#E4E1DC] flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => toggleService(service.id)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'bg-[#182C25] border-[#182C25] text-white'
                            : 'bg-white border-[#E4E1DC] text-[#141413] hover:border-[#182C25]'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>In Booking</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Service</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleBookSpecificService(service.id)}
                        className="text-xs font-medium text-[#141413] hover:text-[#182C25] underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Reserve Slot
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 2: STYLIST PORTFOLIOS */}
        <section id="stylists" className="py-20 border-t border-[#E4E1DC]">
          <div className="max-w-[1200px] mx-auto px-6 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-medium text-[#57544F] tracking-wide">
                  Principal Artists
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#141413] [text-wrap:balance]">
                  Stylist Portfolios & Craft
                </h2>
              </div>
              <p className="text-sm text-[#57544F] max-w-sm">
                Select any artist to inspect their monograph portfolio, formulation
                notes, and live chair availability.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {STYLISTS.map((stylist) => (
                <article
                  key={stylist.id}
                  className="bg-white border border-[#E4E1DC] rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setPortfolioStylist(stylist)}
                      className="block w-full aspect-[3/4] overflow-hidden bg-[#EFECE8] cursor-pointer text-left"
                    >
                      <ResilientImage
                        src={ASSET_URLS[stylist.imageKey]}
                        alt={`${stylist.name}, ${stylist.role} at Maison Sora`}
                        className="w-full h-full object-cover object-top"
                      />
                    </button>

                    <div className="p-6 space-y-3">
                      <p className="text-xs text-[#57544F]">
                        {stylist.role} ·{' '}
                        <span className="font-mono tabular-nums">
                          {stylist.yearsExperience} yrs
                        </span>{' '}
                        · {stylist.location}
                      </p>
                      <h3 className="font-serif text-2xl font-semibold text-[#141413]">
                        {stylist.name}
                      </h3>
                      <p className="text-sm text-[#57544F] leading-relaxed">
                        {stylist.bio}
                      </p>
                      <p className="text-xs text-[#141413] pt-1">
                        {stylist.specialties.join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t border-[#E4E1DC] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setPortfolioStylist(stylist)}
                      className="text-xs font-medium text-[#141413] hover:text-[#182C25] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      View Portfolio ({stylist.portfolio.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBookStylist(stylist.id)}
                      className="px-4 py-2 bg-[#182C25] hover:bg-[#11201B] text-white text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Book Chair
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3: EDITORIAL LOOKBOOK */}
        <section
          id="lookbook"
          className="py-20 border-t border-[#E4E1DC] bg-white"
        >
          <div className="max-w-[1200px] mx-auto px-6 space-y-10">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-medium text-[#57544F] tracking-wide">
                Seasonal Archive
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#141413] [text-wrap:balance]">
                Signature Lookbook Studies
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <article className="border border-[#E4E1DC] rounded-xl overflow-hidden bg-[#F8F7F5]">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE8]">
                  <ResilientImage
                    src={ASSET_URLS.editorial_cut}
                    alt="The Glass French Bob architectural haircut study by Elena Vance"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-[#57544F]">
                      Cut Study · Elena Vance ·{' '}
                      <span className="font-mono tabular-nums">75 min</span>
                    </p>
                    <h3 className="font-serif text-2xl font-semibold text-[#141413]">
                      The Glass French Bob
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBookLook('svc-french-bob', 'stylist-elena')}
                    className="px-4 py-2.5 bg-[#182C25] hover:bg-[#11201B] text-white text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Book This Look
                  </button>
                </div>
              </article>

              <article className="border border-[#E4E1DC] rounded-xl overflow-hidden bg-[#F8F7F5]">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE8]">
                  <ResilientImage
                    src={ASSET_URLS.gloss_color}
                    alt="Honey-Chestnut Illumination dimensional hair color study by Kenji Takahashi"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-[#57544F]">
                      Color Study · Kenji Takahashi ·{' '}
                      <span className="font-mono tabular-nums">165 min</span>
                    </p>
                    <h3 className="font-serif text-2xl font-semibold text-[#141413]">
                      Honey-Chestnut Illumination
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBookLook('svc-lived-balayage', 'stylist-kenji')}
                    className="px-4 py-2.5 bg-[#182C25] hover:bg-[#11201B] text-white text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Book This Look
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 4: RESERVATIONS & RECEIPTS */}
        <ReservationLookup latestBooking={latestBooking} />
      </main>

      <footer className="bg-white border-t border-[#E4E1DC] py-10">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[#57544F]">
          <div className="space-y-1">
            <p className="font-serif text-lg font-semibold text-[#141413]">
              Maison Sora
            </p>
            <p>142 Mercer Street, SoHo, New York · Tue–Sun 09:30 – 19:30</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#services" className="hover:text-[#141413] whitespace-nowrap">
              Services
            </a>
            <a href="#stylists" className="hover:text-[#141413] whitespace-nowrap">
              Stylists
            </a>
            <a href="#reservations" className="hover:text-[#141413] whitespace-nowrap">
              Reservations
            </a>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="font-medium text-[#182C25] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Book Appointment
            </button>
          </div>
        </div>
      </footer>

      <StylistPortfolioModal
        stylist={portfolioStylist}
        onClose={() => setPortfolioStylist(null)}
        onBookStylist={handleBookStylist}
      />

      <BookingDrawer
        isOpen={drawerOpen}
        selectedServiceIds={selectedServiceIds}
        selectedStylistId={selectedStylistId}
        onToggleService={toggleService}
        onSelectStylist={setSelectedStylistId}
        onClose={() => setDrawerOpen(false)}
        onBookingConfirmed={(booking) => setLatestBooking(booking)}
        onInspectReservation={handleInspectReservation}
      />
    </div>
  );
}
