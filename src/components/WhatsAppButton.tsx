import { MessageCircle } from 'lucide-react';
import { buildWhatsAppHref, type SiteContentConfig } from '../types/klorix';

interface WhatsAppButtonProps {
  siteContent: SiteContentConfig;
}

export function WhatsAppButton({ siteContent }: WhatsAppButtonProps) {
  if (!siteContent.whatsappEnabled) return null;

  const href = buildWhatsAppHref(siteContent.whatsappNumber, siteContent.whatsappMessage);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={siteContent.whatsappLabel || 'Chat on WhatsApp'}
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#22c55e] hover:bg-[#16a34a] text-white font-bold text-xs sm:text-sm px-4 py-2.5 shadow-[0_12px_28px_-8px_rgba(34,197,94,0.75)] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 whitespace-nowrap"
    >
      <MessageCircle className="w-4 h-4 fill-white/15 shrink-0" />
      <span>{siteContent.whatsappLabel || 'WhatsApp'}</span>
    </a>
  );
}
