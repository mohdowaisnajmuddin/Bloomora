import { AlertCircle, CheckCircle2, LogOut, Package, RefreshCw, Shield } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { useAuth } from '../context/AuthContext';
import { formatUSD } from '../data/defaults';
import { fetchCustomerOrders } from '../lib/firestoreService';
import type { OrderRecord } from '../types';

export function AccountPage() {
  const {
    user,
    authReady,
    isAdmin,
    profile,
    profileLoading,
    resendVerificationEmail,
    refreshAuthAndProfile,
    saveUserProfile,
    logout,
  } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setShippingAddress(profile.shippingAddress || '');
      setCity(profile.city || '');
      setStateVal(profile.state || '');
      setPostalCode(profile.postalCode || '');
      setCountry(profile.country || 'United States');
    } else if (user) {
      setDisplayName(user.displayName || '');
    }
  }, [profile, user]);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    setOrdersLoading(true);
    fetchCustomerOrders(user.uid)
      .then((data) => setOrders(data))
      .catch((err) => {
        console.error('Failed loading orders:', err);
      })
      .finally(() => setOrdersLoading(false));
  }, [authReady, user]);

  if (!authReady) {
    return (
      <div className="min-h-[70vh] bg-[#080611] flex items-center justify-center text-sm text-[#C9BDD9]">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);
    setSaving(true);
    try {
      await saveUserProfile({
        email: user.email || '',
        displayName: displayName.trim() || 'Bloomora Customer',
        phone,
        shippingAddress,
        city,
        state: stateVal,
        postalCode,
        country,
      });
      setStatusMessage('Your profile and saved shipping details were updated.');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await resendVerificationEmail();
      setStatusMessage('Verification email sent. Please check your inbox and spam folder.');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not send verification email.');
    }
  };

  return (
    <>
      <PageMeta
        title="Customer Account | Bloomora"
        description="Manage your Bloomora customer profile, email verification, and order history."
      />

      <div className="bg-[#080611] min-h-screen py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Account Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#C9BDD9]/12 pb-6">
            <div className="space-y-1">
              <p className="text-xs text-[#E8C6F5]">{user.email}</p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                Customer Account
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9671C7]/20 border border-[#9671C7]/45 text-[#E8C6F5] hover:text-white text-xs font-medium"
                >
                  <Shield className="w-4 h-4" aria-hidden="true" />
                  <span>Open Admin Dashboard</span>
                </Link>
              )}
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#100B21] border border-[#C9BDD9]/20 hover:border-[#C9BDD9]/45 text-xs font-medium text-[#C9BDD9] hover:text-white cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Email Verification Gate */}
          {!user.emailVerified && (
            <div className="p-6 rounded-2xl bg-[#100B21] border border-[#9671C7]/45 space-y-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#E8C6F5] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-white">
                    Verify your email address
                  </h2>
                  <p className="text-sm text-[#C9BDD9] leading-relaxed">
                    To protect your shipping information and order records, please verify your email
                    address ({user.email}) using the link we sent to your inbox.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pl-8">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="px-4 py-2 rounded-lg bg-[#9671C7] hover:bg-[#825cb8] text-white text-xs font-medium cursor-pointer"
                >
                  Resend Verification Email
                </button>
                <button
                  type="button"
                  onClick={() => void refreshAuthAndProfile()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#C9BDD9]/25 hover:border-[#C9BDD9]/50 text-xs font-medium text-white cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>I Verified My Email</span>
                </button>
              </div>
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="flex items-center gap-2.5 p-4 rounded-xl bg-[#100B21] border border-[#9671C7]/45 text-xs text-[#E8C6F5]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#9671C7]" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-center gap-2.5 p-4 rounded-xl bg-[#100B21] border border-rose-500/40 text-xs text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Customer Profile Form */}
            <section className="lg:col-span-6 p-6 sm:p-7 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-semibold text-white">
                  Profile & Shipping Preferences
                </h2>
                <p className="text-xs text-[#C9BDD9]">
                  Stored privately for your verified Bloomora account.
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="prof-name" className="block text-xs text-[#C9BDD9]">
                    Full Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    disabled={!user.emailVerified || profileLoading}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm disabled:opacity-50 focus:outline-none focus:border-[#9671C7]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="prof-phone" className="block text-xs text-[#C9BDD9]">
                    Phone (optional)
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    disabled={!user.emailVerified || profileLoading}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm disabled:opacity-50 focus:outline-none focus:border-[#9671C7]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="prof-addr" className="block text-xs text-[#C9BDD9]">
                    Street Address
                  </label>
                  <input
                    id="prof-addr"
                    type="text"
                    disabled={!user.emailVerified || profileLoading}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm disabled:opacity-50 focus:outline-none focus:border-[#9671C7]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="prof-city" className="block text-xs text-[#C9BDD9]">
                      City
                    </label>
                    <input
                      id="prof-city"
                      type="text"
                      disabled={!user.emailVerified || profileLoading}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm disabled:opacity-50 focus:outline-none focus:border-[#9671C7]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="prof-state" className="block text-xs text-[#C9BDD9]">
                      State
                    </label>
                    <input
                      id="prof-state"
                      type="text"
                      disabled={!user.emailVerified || profileLoading}
                      value={stateVal}
                      onChange={(e) => setStateVal(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm disabled:opacity-50 focus:outline-none focus:border-[#9671C7]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="prof-zip" className="block text-xs text-[#C9BDD9]">
                      Postal Code
                    </label>
                    <input
                      id="prof-zip"
                      type="text"
                      disabled={!user.emailVerified || profileLoading}
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm disabled:opacity-50 focus:outline-none focus:border-[#9671C7]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="prof-country" className="block text-xs text-[#C9BDD9]">
                      Country
                    </label>
                    <input
                      id="prof-country"
                      type="text"
                      disabled={!user.emailVerified || profileLoading}
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm disabled:opacity-50 focus:outline-none focus:border-[#9671C7]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!user.emailVerified || saving || profileLoading}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] hover:opacity-95 disabled:opacity-50 text-white text-sm font-medium transition-opacity cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </form>
            </section>

            {/* Customer Order History */}
            <section className="lg:col-span-6 p-6 sm:p-7 rounded-2xl bg-[#100B21] border border-[#C9BDD9]/12 space-y-5">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h2 className="font-display text-xl font-semibold text-white">Order History</h2>
                  <p className="text-xs text-[#C9BDD9]">
                    Orders linked to your verified Bloomora account.
                  </p>
                </div>
                <Package className="w-5 h-5 text-[#9671C7]" aria-hidden="true" />
              </div>

              {!user.emailVerified ? (
                <p className="text-sm text-[#C9BDD9] py-6">
                  Verify your email address to view linked orders.
                </p>
              ) : ordersLoading ? (
                <p className="text-sm text-[#C9BDD9] py-6">Loading your orders...</p>
              ) : orders.length === 0 ? (
                <div className="py-8 text-center space-y-3 border border-dashed border-[#C9BDD9]/15 rounded-xl p-6">
                  <p className="text-sm text-white font-medium">No orders recorded yet</p>
                  <p className="text-xs text-[#C9BDD9] leading-relaxed">
                    Bloomora is currently in pre-launch mode. Join the waitlist to receive launch
                    notifications when orders open.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="p-4 rounded-xl bg-[#080611] border border-[#C9BDD9]/12 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-sm font-semibold text-white">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs text-[#E8C6F5]">
                          {order.orderStatus} · {order.paymentStatus}
                        </span>
                      </div>
                      <p className="text-xs text-[#C9BDD9]">
                        {order.productTitle} × {order.quantity} ·{' '}
                        <span className="text-white font-medium tabular-nums">
                          {formatUSD(order.sellingTotal)}
                        </span>
                      </p>
                      {order.trackingNumber && (
                        <p className="text-xs text-[#C9BDD9] font-mono-tabular">
                          Tracking ({order.shippingCarrier || 'Carrier'}): {order.trackingNumber}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
