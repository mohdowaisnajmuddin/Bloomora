import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { FAQItem } from '../data/defaults';

interface FaqAccordionProps {
  items: FAQItem[];
}

export function FaqAccordion({ items }: FaqAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="divide-y divide-[#C9BDD9]/12 border-y border-[#C9BDD9]/12">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className="py-5">
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${item.id}`}
              className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9671C7] rounded-md py-1"
            >
              <span className="text-base sm:text-lg font-medium text-white group-hover:text-[#E8C6F5] transition-colors">
                {item.question}
              </span>
              <ChevronDown
                className={`w-5 h-5 text-[#9671C7] shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isOpen && (
              <div id={`faq-panel-${item.id}`} className="pt-3 pr-8 space-y-2">
                <p className="text-sm sm:text-base text-[#C9BDD9] leading-relaxed">{item.answer}</p>
                {item.verificationNote && (
                  <p className="text-xs text-[#E8C6F5]/80">{item.verificationNote}</p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
