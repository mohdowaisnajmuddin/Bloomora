import type { ReactNode } from 'react';
import { PageMeta } from '../components/PageMeta';
import { useStore } from '../context/StoreContext';

function PolicyLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <>
      <PageMeta title={`${title} | Bloomora`} description={description} />
      <div className="bg-[#080611] min-h-screen py-14 sm:py-20">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="space-y-3 border-b border-[#C9BDD9]/12 pb-6">
            <p className="text-xs text-[#E8C6F5]">
              Pre-Launch Policy Draft · Subject to final business & legal confirmation
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {title}
            </h1>
          </div>
          <div className="space-y-6 text-sm sm:text-base text-[#C9BDD9] leading-relaxed">
            {children}
          </div>
        </article>
      </div>
    </>
  );
}

export function ShippingPolicyPage() {
  const { settings } = useStore();
  return (
    <PolicyLayout
      title="Shipping Policy"
      description="Pre-launch draft shipping policy for Bloomora United States deliveries."
    >
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">1. Pre-Launch Status</h2>
        <p>
          Bloomora is currently in pre-launch mode. No live orders are dispatched until supplier
          verification, packaging checks, and fulfillment carrier agreements are finalized.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">
          2. Target Market & Estimated Transit
        </h2>
        <p>{settings.shippingNotice}</p>
        <p>
          Initial deliveries will serve United States addresses. Exact processing times, shipping
          rates, and carrier transit windows will be published on this page prior to launch.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">3. Order Tracking</h2>
        <p>
          Once live orders ship, tracking numbers will be visible inside your verified Bloomora
          Customer Account and on the Track Order page.
        </p>
      </section>
    </PolicyLayout>
  );
}

export function RefundPolicyPage() {
  const { settings } = useStore();
  return (
    <PolicyLayout
      title="Refund Policy"
      description="Pre-launch draft return and refund policy for Bloomora GalaxyGlow."
    >
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">1. Draft Policy Notice</h2>
        <p>
          This refund policy is a pre-launch draft pending final supplier inspection and business
          entity registration.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">
          2. Damaged or Defective Items
        </h2>
        <p>
          Once orders open, if an item arrives damaged or non-functional, customers may contact{' '}
          <a href={`mailto:${settings.contactEmail}`} className="text-[#E8C6F5] underline">
            {settings.contactEmail}
          </a>{' '}
          with their order number and photos to request a replacement or refund under finalized
          launch terms.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">3. Pre-Launch Payments</h2>
        <p>
          Live payments are currently disabled. No charges are collected from waitlist signups or
          shopping cart previews.
        </p>
      </section>
    </PolicyLayout>
  );
}

export function PrivacyPolicyPage() {
  const { settings } = useStore();
  return (
    <PolicyLayout
      title="Privacy Policy"
      description="Pre-launch draft privacy policy detailing how Bloomora collects and protects customer and waitlist data."
    >
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">1. Data Minimization</h2>
        <p>
          Bloomora collects only the information necessary to provide pre-launch waitlist
          notifications, customer account access, and future order fulfillment.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">
          2. Waitlist, Turnstile Verification & Account Data Security
        </h2>
        <p>
          Waitlist email addresses require explicit consent and server-side Cloudflare Turnstile
          bot verification prior to submission. Emails are stored under a deterministic SHA-256
          document identifier to prevent duplicate signups, inside access-restricted collections
          readable only by verified Bloomora administrators. Customer profiles and order histories
          are isolated to each verified account holder.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">3. Local Cart Storage</h2>
        <p>
          Shopping cart selections are saved locally in your browser via localStorage so your bag
          persists across visits without tracking cookies.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">4. Deletion Requests</h2>
        <p>
          To request removal from the waitlist or deletion of your account data, email{' '}
          <a href={`mailto:${settings.contactEmail}`} className="text-[#E8C6F5] underline">
            {settings.contactEmail}
          </a>
          .
        </p>
      </section>
    </PolicyLayout>
  );
}

export function TermsPage() {
  return (
    <PolicyLayout
      title="Terms and Conditions"
      description="Pre-launch draft terms and conditions for using the Bloomora website."
    >
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">1. Pre-Launch Preview</h2>
        <p>
          This website operates in pre-launch mode while trademark clearance, supplier safety
          verification, logistics, and payment processing setup are completed. Planned launch prices
          and bundle tiers (Solo Glow, Duo Glow, and Galaxy Trio), illustrative imagery, and
          specifications are subject to final confirmation prior to order opening.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">
          2. No Binding Purchase Obligation
        </h2>
        <p>
          Joining the waitlist or adding items to your pre-launch shopping cart does not constitute
          a purchase contract or reserve inventory.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-white">3. Intellectual Property</h2>
        <p>
          All Bloomora branding, copy, and site design elements remain the property of Bloomora
          subject to applicable trademark clearance.
        </p>
      </section>
    </PolicyLayout>
  );
}
