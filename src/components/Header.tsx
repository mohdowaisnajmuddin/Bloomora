import { Menu, ShoppingBag, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { BloomoraLogo } from './BloomoraLogo';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/product/galaxyglow', label: 'Shop' },
  { to: '/about', label: 'About Us' },
  { to: '/faqs', label: 'FAQs' },
  { to: '/contact', label: 'Contact' },
];

export function Header() {
  const { settings } = useStore();
  const { totalItems, openDrawer } = useCart();
  const { user, isAdmin } = useAuth();
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[#080611]/90 border-b border-[#C9BDD9]/12">
      {/* Slim Announcement Bar */}
      <div className="w-full bg-gradient-to-r from-[#100B21] via-[#1E1438] to-[#100B21] border-b border-[#C9BDD9]/10 px-4 py-1.5 text-center">
        <p className="text-xs text-[#E8C6F5] tracking-wide truncate">
          {settings.announcementText}
        </p>
      </div>

      {/* Three-Zone Top Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark + Celestial Star */}
        <Link
          to="/"
          aria-label="Bloomora Home"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9671C7] rounded-md"
        >
          <BloomoraLogo size="md" />
        </Link>

        {/* Zone 2: Concise Single-Line Navigation */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `text-sm whitespace-nowrap shrink-0 transition-colors duration-150 py-1 border-b ${
                  isActive
                    ? 'text-white border-[#9671C7]'
                    : 'text-[#C9BDD9] border-transparent hover:text-white hover:border-[#C9BDD9]/40'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Account + Shopping Cart Action */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {isAdmin && (
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center text-xs font-medium text-[#E8C6F5] hover:text-white transition-colors whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-md border border-[#9671C7]/35 hover:border-[#9671C7]"
            >
              Admin
            </Link>
          )}

          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'Customer account' : 'Sign in'}
            className="hidden sm:inline-flex items-center gap-1.5 text-sm text-[#C9BDD9] hover:text-white transition-colors whitespace-nowrap shrink-0 px-2.5 py-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9671C7]"
          >
            <User className="w-4 h-4" aria-hidden="true" />
            <span>{user ? 'Account' : 'Sign In'}</span>
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open shopping cart, ${totalItems} items`}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#100B21] hover:bg-[#191233] border border-[#C9BDD9]/20 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9671C7] cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#E8C6F5]" aria-hidden="true" />
            <span className="tabular-nums">{totalItems}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#C9BDD9] hover:text-white hover:bg-[#100B21] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#080611] border-t border-[#C9BDD9]/12 px-4 py-4 space-y-1 max-h-[75vh] overflow-y-auto"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block px-3.5 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#100B21] text-white'
                    : 'text-[#C9BDD9] hover:text-white hover:bg-[#100B21]/60'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <div className="pt-2 mt-2 border-t border-[#C9BDD9]/12 flex flex-col gap-1">
            <Link
              to="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-3 rounded-lg text-sm text-[#C9BDD9] hover:text-white hover:bg-[#100B21]/60"
            >
              Shopping Cart ({totalItems})
            </Link>
            <Link
              to="/track-order"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-3 rounded-lg text-sm text-[#C9BDD9] hover:text-white hover:bg-[#100B21]/60"
            >
              Track Order
            </Link>
            <Link
              to={user ? '/account' : '/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-3 rounded-lg text-sm text-[#C9BDD9] hover:text-white hover:bg-[#100B21]/60"
            >
              {user ? 'Customer Account' : 'Sign In / Register'}
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-3 rounded-lg text-sm text-[#E8C6F5] hover:text-white hover:bg-[#100B21]/60"
              >
                Admin Dashboard
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
