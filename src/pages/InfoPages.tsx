import { CheckCircle2, Mail, PackageSearch, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FaqAccordion } from '../components/FaqAccordion';
import { PageMeta } from '../components/PageMeta';
import { ResilientImage } from '../components/ResilientImage';
import { WaitlistForm } from '../components/WaitlistForm';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatUSD, PRODUCT_FAQS, PRODUCT_IMAGES } from '../data/defaults';
import { fetchCustomerOrders } from '../lib/firestoreService';
import type { OrderRecord } from '../types';

export function AboutPage() {
  return (
    <>
      <PageMeta
        title="About Us | Bloomora"
        description="Learn about Bloomora's Cosmic Luxury lighting vision and pre-launch commitment to verified quality."
      />
      <div className="bg-[#080611] min-h-screen py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="space-y-4 max-w-3xl">
            <p className="text-xs text-[#E8C6F5] tracking-wide">Our Story</p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white text-balance">
              Turning Everyday Rooms Into Quiet Universes
            </h1>
            <p className="text-base text-[#C9BDD9] leading-relaxed">
              Bloomora was created around a simple belief: lighting shapes how a room feels long
              before anything else. Whether winding down in a college dorm, resetting after a long
              workday, or hosting friends for a winter celebration, ambient light turns four walls
              into an intentional space.
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden border border-[#C9BDD9]/15 aspect-video bg-[#100B21]">
            <ResilientImage
              src={PRODUCT_IMAGES.bedroomAfter}
              alt="Cozy bedroom illuminated by Bloomora GalaxyGlow"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-2.5">
              <h2 className="font-display text-xl font-semibold text-white">Focused Craft</h2>
              <p className="text-sm text-[#C9BDD9] leading-relaxed">
                We start with one thoughtfully curated product—Bloomora GalaxyGlow—so every detail
                from packaging clarity to customer care receives full attention.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-2.5">
              <h2 className="font-display text-xl font-semibold text-white">Transparent Launch</h2>
              <p className="text-sm text-[#C9BDD9] leading-relaxed">
                We publish supplier-listed specs clearly and wait until sample inspection, shipping
                timelines, and payment checks are verified before opening live checkout.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-2.5">
              <h2 className="font-display text-xl font-semibold text-white">US Customer Care</h2>
              <p className="text-sm text-[#C9BDD9] leading-relaxed">
                Built for students, young adults, couples, gamers, and gift shoppers across the
                United States seeking approachable cosmic atmosphere.
              </p>
            </div>
          </div>

          <div className="p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-white">
              Be Part of Our Universe
            </h2>
            <WaitlistForm source="homepage" />
          </div>
        </div>
      </div>
    </>
  );
}

export function ContactPage() {
  const { settings } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Pre-Launch Inquiry');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [draftedBody, setDraftedBody] = useState('');
  const [draftedSubject, setDraftedSubject] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const subject = `[Bloomora ${topic}] Inquiry from ${name.trim()}`;
    const body = `Name: ${name.trim()}\nReply-To: ${email.trim()}\nTopic: ${topic}\n\n${message.trim()}`;
    setDraftedSubject(subject);
    setDraftedBody(body);
    setCopied(false);
    setSent(true);
  };

  const handleCopyInquiry = async () => {
    try {
      await navigator.clipboard.writeText(`${draftedSubject}\n\n${draftedBody}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const mailtoHref = `mailto:${settings.contactEmail}?subject=${encodeURIComponent(
    draftedSubject
  )}&body=${encodeURIComponent(draftedBody)}`;

  return (
    <>
      <PageMeta
        title="Contact Us | Bloomora"
        description="Get in touch with Bloomora regarding GalaxyGlow pre-launch availability, gifting, or order support."
      />
      <div className="bg-[#080611] min-h-screen py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs text-[#E8C6F5] tracking-wide">Support</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Contact Bloomora
            </h1>
            <p className="text-sm text-[#C9BDD9] leading-relaxed">
              Have questions about Bloomora GalaxyGlow, seasonal gifting, or pre-launch updates?
              Prepare an inquiry below or email us directly.
            </p>
            <div className="p-5 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <Mail className="w-4 h-4 text-[#9671C7]" aria-hidden="true" />
                <span>Direct Email</span>
              </div>
              <a
                href={`mailto:${settings.contactEmail}`}
                className="text-sm text-[#E8C6F5] hover:underline break-all"
              >
                {settings.contactEmail}
              </a>
              <p className="text-xs text-[#C9BDD9]/75 pt-1">
                Target market: United States · Pre-launch support desk
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15">
            {sent ? (
              <div className="py-6 space-y-5">
                <div className="text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-[#9671C7] mx-auto" aria-hidden="true" />
                  <h2 className="font-display text-2xl font-semibold text-white">
                    Inquiry Ready to Send
                  </h2>
                  <p className="text-sm text-[#C9BDD9] max-w-md mx-auto leading-relaxed">
                    Automated helpdesk email relay is disabled during pre-launch. Open your email
                    app with your message pre-filled, or copy the formatted text below to send to{' '}
                    <span className="text-white">{settings.contactEmail}</span>.
                  </p>
                </div>

                <pre className="p-4 rounded-xl bg-[#080611] border border-[#C9BDD9]/15 text-xs text-[#C9BDD9] whitespace-pre-wrap font-mono-tabular">
                  {draftedSubject}
                  {'\n\n'}
                  {draftedBody}
                </pre>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-xs font-medium"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>Open Email App</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyInquiry()}
                    className="px-5 py-2.5 rounded-xl border border-[#C9BDD9]/25 text-xs text-white cursor-pointer"
                  >
                    {copied ? 'Copied to Clipboard' : 'Copy Message'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="px-5 py-2.5 rounded-xl border border-[#C9BDD9]/15 text-xs text-[#C9BDD9] hover:text-white cursor-pointer"
                  >
                    Edit Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="contact-name" className="block text-xs text-[#C9BDD9]">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm focus:outline-none focus:border-[#9671C7]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="contact-email" className="block text-xs text-[#C9BDD9]">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm focus:outline-none focus:border-[#9671C7]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-topic" className="block text-xs text-[#C9BDD9]">
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm focus:outline-none focus:border-[#9671C7]"
                  >
                    <option value="Pre-Launch Inquiry">Pre-Launch Inquiry</option>
                    <option value="Product Specifications">Product Specifications</option>
                    <option value="Order Support">Order Support</option>
                    <option value="Gifting & Partnerships">Gifting & Partnerships</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-msg" className="block text-xs text-[#C9BDD9]">
                    Message
                  </label>
                  <textarea
                    id="contact-msg"
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm focus:outline-none focus:border-[#9671C7]"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-sm font-medium cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Prepare Email Inquiry</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export function FaqsPage() {
  return (
    <>
      <PageMeta
        title="Frequently Asked Questions | Bloomora"
        description="Answers to common questions about Bloomora GalaxyGlow, USB power, dimensions, shipping, and returns."
      />
      <div className="bg-[#080611] min-h-screen py-14 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-3">
            <p className="text-xs text-[#E8C6F5] tracking-wide">Knowledge Base</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Frequently Asked Questions
            </h1>
            <p className="text-sm text-[#C9BDD9]">
              Every specification is transparently marked when pending final supplier inspection.
            </p>
          </div>
          <FaqAccordion items={PRODUCT_FAQS} />
        </div>
      </div>
    </>
  );
}

export function TrackOrderPage() {
  const { user, authReady } = useAuth();
  const [orderQuery, setOrderQuery] = useState('');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    setLoading(true);
    fetchCustomerOrders(user.uid)
      .then((list) => setOrders(list))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [authReady, user]);

  const filtered = orders.filter((o) =>
    orderQuery.trim()
      ? o.orderNumber.toLowerCase().includes(orderQuery.trim().toLowerCase()) ||
        (o.trackingNumber || '').toLowerCase().includes(orderQuery.trim().toLowerCase())
      : true
  );

  return (
    <>
      <PageMeta
        title="Track Order | Bloomora"
        description="Track your Bloomora GalaxyGlow order status and shipping carrier updates securely."
      />
      <div className="bg-[#080611] min-h-screen py-14 sm:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="space-y-2">
            <p className="text-xs text-[#E8C6F5] tracking-wide">Fulfillment Status</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Track Your Order
            </h1>
            <p className="text-sm text-[#C9BDD9]">
              For your shipping privacy, order details and tracking numbers are accessible only to
              your signed-in, verified Bloomora account.
            </p>
          </div>

          {!authReady ? (
            <p className="text-sm text-[#C9BDD9]">Checking authentication...</p>
          ) : !user ? (
            <div className="p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-4">
              <div className="flex items-center gap-3 text-white">
                <PackageSearch className="w-6 h-6 text-[#9671C7]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold">Sign in to view your orders</h2>
              </div>
              <p className="text-sm text-[#C9BDD9]">
                Sign in with the verified email associated with your Bloomora order to view real-time
                processing and carrier tracking updates.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-sm font-medium"
              >
                Sign In to Track Orders
              </Link>
            </div>
          ) : !user.emailVerified ? (
            <div className="p-6 rounded-2xl bg-[#100B21] border border-[#9671C7]/40 space-y-3">
              <p className="text-sm text-white font-medium">Email verification required</p>
              <p className="text-xs text-[#C9BDD9]">
                Please verify your email in your Account page before viewing order tracking records.
              </p>
              <Link to="/account" className="text-xs text-[#E8C6F5] underline">
                Go to Customer Account
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <label htmlFor="track-search" className="sr-only">
                  Filter by Order ID or Tracking Number
                </label>
                <input
                  id="track-search"
                  type="text"
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                  placeholder="Filter by Order ID (e.g. BLM-1001) or tracking number"
                  className="w-full h-12 px-4 rounded-xl bg-[#100B21] border border-[#C9BDD9]/20 text-white text-sm focus:outline-none focus:border-[#9671C7]"
                />
              </div>

              {loading ? (
                <p className="text-sm text-[#C9BDD9]">Loading your orders...</p>
              ) : filtered.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 text-center space-y-2">
                  <p className="text-sm text-white font-medium">No matching orders found</p>
                  <p className="text-xs text-[#C9BDD9]">
                    Bloomora is currently in pre-launch mode; orders placed after launch will appear
                    here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filtered.map((order) => (
                    <div
                      key={order.id}
                      className="p-6 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-tabular text-base font-semibold text-white">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs text-[#E8C6F5]">{order.orderStatus}</span>
                      </div>
                      <p className="text-sm text-[#C9BDD9]">
                        {order.productTitle} × {order.quantity} · {formatUSD(order.sellingTotal)}
                      </p>
                      <div className="pt-2 border-t border-[#C9BDD9]/10 text-xs text-[#C9BDD9] space-y-1">
                        <p>
                          Destination: {order.shippingCity}, {order.shippingState}{' '}
                          {order.shippingPostalCode}
                        </p>
                        {order.trackingNumber ? (
                          <p className="font-mono-tabular text-white">
                            {order.shippingCarrier || 'Carrier'}: {order.trackingNumber}
                          </p>
                        ) : (
                          <p>Tracking number will appear once fulfilled by carrier.</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function NotFoundPage() {
  return (
    <>
      <PageMeta
        title="Page Not Found | Bloomora"
        description="The requested Bloomora page could not be found."
      />
      <div className="min-h-[75vh] bg-[#080611] flex items-center justify-center px-4 py-20 text-center">
        <div className="max-w-md space-y-5">
          <p className="font-mono-tabular text-sm text-[#E8C6F5]">404</p>
          <h1 className="font-display text-4xl font-semibold text-white">
            Lost in Deep Space
          </h1>
          <p className="text-sm text-[#C9BDD9] leading-relaxed">
            The page you are looking for does not exist or may have moved.
          </p>
          <div className="flex items-center justify-center gap-4 pt-2">
            <Link
              to="/"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] text-white text-sm font-medium"
            >
              Return Home
            </Link>
            <Link
              to="/product/galaxyglow"
              className="px-5 py-2.5 rounded-xl border border-[#C9BDD9]/25 text-white text-sm font-medium"
            >
              View GalaxyGlow
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
