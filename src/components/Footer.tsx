import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { BloomoraLogo } from './BloomoraLogo';

function safeExternalUrl(rawUrl: string | undefined, fallback: string): string {
  const trimmed = (rawUrl || '').trim();
  if (/^https?:\/\/\S+$/i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function Footer() {
  const { settings } = useStore();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#080611] border-t border-[#C9BDD9]/12 text-[#C9BDD9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <Link to="/" aria-label="Bloomora Home" className="inline-block">
              <BloomoraLogo size="md" />
            </Link>
            <p className="text-sm text-[#C9BDD9] leading-relaxed max-w-xs">
              Your Room. Your Universe. Atmospheric lighting crafted for serene bedrooms, study
              spaces, and memorable gatherings across the United States.
            </p>
            <p className="text-xs text-[#C9BDD9]/80 break-words">
              Pre-launch storefront · Support:{' '}
              <a
                href={`mailto:${settings.contactEmail}`}
                className="text-[#E8C6F5] hover:text-white underline underline-offset-4 break-all"
              >
                {settings.contactEmail}
              </a>
            </p>
          </div>

          {/* Explore Links */}
          <div className="md:col-span-3 space-y-3">
            <h2 className="text-sm font-semibold text-white tracking-wide">Explore</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/product/galaxyglow" className="hover:text-white transition-colors">
                  GalaxyGlow Projector
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/faqs" className="hover:text-white transition-colors">
                  FAQs
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-white transition-colors">
                  Track Order
                </Link>
              </li>
            </ul>
          </div>

          {/* Policy Links */}
          <div className="md:col-span-3 space-y-3">
            <h2 className="text-sm font-semibold text-white tracking-wide">Policies</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/shipping-policy" className="hover:text-white transition-colors">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="hover:text-white transition-colors">
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Terms and Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Social Channels */}
          <div className="md:col-span-2 space-y-3">
            <h2 className="text-sm font-semibold text-white tracking-wide">Follow</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={safeExternalUrl(settings.instagramUrl, 'https://instagram.com')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href={safeExternalUrl(settings.youtubeUrl, 'https://youtube.com')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  YouTube
                </a>
              </li>
              <li>
                <a
                  href={safeExternalUrl(settings.pinterestUrl, 'https://pinterest.com')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Pinterest
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[#C9BDD9]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#C9BDD9]/75">
          <p>© {currentYear} Bloomora. All rights reserved.</p>
          <p>United States Pre-Launch Edition · Policy drafts subject to pre-launch confirmation</p>
        </div>
      </div>
    </footer>
  );
}
