import { AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { checkTurnstileWaitlistStatus, registerForWaitlist } from '../lib/firestoreService';
import type { WaitlistSource } from '../types';

interface WaitlistFormProps {
  source: WaitlistSource;
  compact?: boolean;
}

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: 'dark' | 'light' | 'auto';
      callback?: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    }
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const OCCASIONS = [
  'Everyday Room Decor',
  'Cozy Bedroom & Study',
  'Christmas Gift',
  'New Year 2027',
  "Valentine's Day",
  'Birthday Gift',
];

let turnstileScriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Turnstile script failed')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load Cloudflare Turnstile widget.'));
    document.head.appendChild(script);
  });

  return turnstileScriptPromise;
}

export function WaitlistForm({ source, compact = false }: WaitlistFormProps) {
  const [email, setEmail] = useState('');
  const [occasion, setOccasion] = useState('Everyday Room Decor');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [checkingConfig, setCheckingConfig] = useState(true);
  const [turnstileConfigured, setTurnstileConfigured] = useState(false);
  const [siteKey, setSiteKey] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');

  const widgetContainerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  const [feedback, setFeedback] = useState<{
    status: 'success' | 'duplicate' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    checkTurnstileWaitlistStatus()
      .then((status) => {
        if (!active) return;
        setTurnstileConfigured(status.configured);
        setSiteKey(status.siteKey);
      })
      .finally(() => {
        if (active) setCheckingConfig(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!turnstileConfigured || !siteKey || !widgetContainerRef.current) return;
    let cancelled = false;

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !widgetContainerRef.current || !window.turnstile) return;
        if (widgetIdRef.current) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
        }
        widgetIdRef.current = window.turnstile.render(widgetContainerRef.current, {
          sitekey: siteKey,
          theme: 'dark',
          callback: (token: string) => setTurnstileToken(token),
          'expired-callback': () => setTurnstileToken(''),
          'error-callback': () => setTurnstileToken(''),
        });
      })
      .catch(() => {
        if (!cancelled) {
          setTurnstileConfigured(false);
        }
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [turnstileConfigured, siteKey]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!turnstileConfigured) return;

    setFeedback(null);
    setSubmitting(true);

    try {
      const result = await registerForWaitlist({
        email,
        consentAccepted,
        source,
        occasionInterest: occasion,
        honeypot,
        turnstileToken,
      });
      setFeedback(result);
      if (result.status === 'success') {
        setEmail('');
        setConsentAccepted(false);
      }
      setTurnstileToken('');
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formDisabled = checkingConfig || !turnstileConfigured || submitting;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {!checkingConfig && !turnstileConfigured && (
        <div
          role="status"
          className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#080611] border border-[#9671C7]/35 text-xs text-[#E8C6F5] leading-relaxed"
        >
          <ShieldAlert className="w-4 h-4 text-[#9671C7] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Public waitlist submissions are currently paused while Cloudflare Turnstile server-side
            bot verification is being configured. Contact{' '}
            <Link to="/contact" className="underline text-white">
              Bloomora Support
            </Link>{' '}
            for pre-launch inquiries.
          </span>
        </div>
      )}

      {/* Hidden Honeypot Anti-Bot Field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`website-${source}`}>Leave blank</label>
        <input
          id={`website-${source}`}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-12'}`}>
        <div className={compact ? '' : 'sm:col-span-6'}>
          <label htmlFor={`waitlist-email-${source}`} className="sr-only">
            Email address
          </label>
          <input
            id={`waitlist-email-${source}`}
            type="email"
            required
            disabled={formDisabled}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={
              !checkingConfig && !turnstileConfigured
                ? 'Waitlist verification pending configuration'
                : 'you@example.com'
            }
            className="w-full h-12 px-4 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white placeholder:text-[#C9BDD9]/50 text-sm disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:border-[#9671C7] transition-colors"
          />
        </div>

        {!compact && (
          <div className="sm:col-span-3">
            <label htmlFor={`waitlist-occasion-${source}`} className="sr-only">
              Occasion interest
            </label>
            <select
              id={`waitlist-occasion-${source}`}
              disabled={formDisabled}
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="w-full h-12 px-3 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-[#C9BDD9] text-sm disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:border-[#9671C7] transition-colors"
            >
              {OCCASIONS.map((item) => (
                <option key={item} value={item} className="bg-[#080611] text-white">
                  {item}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className={compact ? '' : 'sm:col-span-3'}>
          <button
            type="submit"
            disabled={formDisabled || !turnstileToken}
            className="w-full h-12 px-6 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-medium transition-opacity shadow-[0_0_24px_rgba(150,113,199,0.28)] whitespace-nowrap cursor-pointer"
          >
            {checkingConfig
              ? 'Checking Verification...'
              : !turnstileConfigured
              ? 'Waitlist Paused'
              : submitting
              ? 'Verifying...'
              : 'Join Waitlist'}
          </button>
        </div>
      </div>

      {turnstileConfigured && (
        <div
          ref={widgetContainerRef}
          className="min-h-[65px] flex items-center"
          aria-label="Cloudflare Turnstile human verification"
        />
      )}

      <label
        className={`flex items-start gap-3 text-xs text-[#C9BDD9] select-none ${
          formDisabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <input
          type="checkbox"
          disabled={formDisabled}
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-0.5 w-4 h-4 rounded border-[#C9BDD9]/30 bg-[#080611] accent-[#9671C7] shrink-0"
        />
        <span>
          I agree to receive pre-launch availability updates for Bloomora GalaxyGlow and accept the{' '}
          <Link to="/privacy-policy" className="text-[#E8C6F5] underline underline-offset-2">
            Privacy Policy
          </Link>
          . No spam, unsubscribe anytime.
        </span>
      </label>

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-xs leading-relaxed ${
            feedback.status === 'success'
              ? 'bg-[#100B21] border-[#9671C7]/45 text-[#E8C6F5]'
              : feedback.status === 'duplicate'
              ? 'bg-[#100B21] border-[#4169E1]/45 text-[#C9BDD9]'
              : 'bg-[#100B21] border-rose-500/40 text-rose-200'
          }`}
        >
          {feedback.status === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#9671C7] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </form>
  );
}
