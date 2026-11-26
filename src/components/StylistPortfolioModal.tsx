import { useEffect, useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { ASSET_URLS } from '../data/assets';
import { Stylist } from '../shared/catalog';
import { ResilientImage } from './ResilientImage';

interface StylistPortfolioModalProps {
  stylist: Stylist | null;
  onClose: () => void;
  onBookStylist: (stylistId: string) => void;
}

export function StylistPortfolioModal({
  stylist,
  onClose,
  onBookStylist,
}: StylistPortfolioModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [stylist?.id]);

  useEffect(() => {
    if (!stylist) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [stylist, onClose]);

  if (!stylist) return null;

  const activeWork = stylist.portfolio[activeIndex] ?? stylist.portfolio[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stylist-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white border border-[#E4E1DC] rounded-xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E1DC]">
          <div>
            <p className="text-xs text-[#57544F] tracking-wide">
              {stylist.role} · {stylist.yearsExperience} Years · {stylist.location}
            </p>
            <h3
              id="stylist-modal-title"
              className="font-serif text-2xl font-semibold text-[#141413]"
            >
              {stylist.name} — Portfolio Monograph
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portfolio"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#57544F] hover:text-[#141413] hover:bg-[#EFECE8] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 bg-[#EFECE8] p-6 flex flex-col justify-between">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#E4E1DC]">
              <ResilientImage
                src={ASSET_URLS[activeWork.imageKey]}
                alt={`${activeWork.title} by ${stylist.name}`}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              {stylist.portfolio.map((piece, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={piece.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#182C25] ring-1 ring-[#182C25]'
                        : 'border-[#E4E1DC] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#E4E1DC]">
                      <ResilientImage
                        src={ASSET_URLS[piece.imageKey]}
                        alt={piece.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-2 bg-white">
                      <p className="text-xs font-medium text-[#141413] truncate">
                        {piece.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[#57544F] mb-1">
                  Selected Study · {activeWork.year} ·{' '}
                  <span className="font-mono tabular-nums">{activeWork.durationLabel}</span>
                </p>
                <h4 className="font-serif text-2xl font-semibold text-[#141413]">
                  {activeWork.title}
                </h4>
              </div>

              <div className="space-y-4 border-t border-[#E4E1DC] pt-4 text-sm">
                <div>
                  <p className="text-xs font-medium text-[#57544F] mb-1">
                    Technique & Execution
                  </p>
                  <p className="text-[#141413] leading-relaxed">{activeWork.technique}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#57544F] mb-1">
                    Formulation & Finish
                  </p>
                  <p className="text-[#141413] leading-relaxed">{activeWork.formulaNote}</p>
                </div>
              </div>

              <div className="border-t border-[#E4E1DC] pt-4">
                <p className="text-xs font-medium text-[#57544F] mb-1.5">
                  Artist Profile
                </p>
                <p className="text-sm text-[#57544F] leading-relaxed">{stylist.bio}</p>
                <p className="mt-3 text-xs text-[#141413]">
                  Specialties: {stylist.specialties.join(' · ')}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E4E1DC]">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBookStylist(stylist.id);
                }}
                className="w-full py-3 px-5 bg-[#182C25] hover:bg-[#11201B] text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Book with {stylist.name}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
