interface HeaderProps {
  queuedCount: number;
  onOpenBooking: () => void;
}

export function Header({ queuedCount, onOpenBooking }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#F8F7F5]/95 backdrop-blur-sm border-b border-[#E4E1DC]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-serif text-2xl font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#182C25] rounded-sm"
        >
          Maison Sora
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#57544F]"
        >
          <a
            href="#services"
            className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Services
          </a>
          <a
            href="#stylists"
            className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Stylists
          </a>
          <a
            href="#lookbook"
            className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Lookbook
          </a>
          <a
            href="#reservations"
            className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Reservations
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBooking}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#182C25] hover:bg-[#11201B] transition-colors rounded-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#182C25]"
          >
            {queuedCount > 0 ? `Book Appointment (${queuedCount})` : 'Book Appointment'}
          </button>
        </div>
      </div>
    </header>
  );
}
