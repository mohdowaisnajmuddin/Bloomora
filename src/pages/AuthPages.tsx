import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BloomoraLogo } from '../components/BloomoraLogo';
import { PageMeta } from '../components/PageMeta';
import { useAuth } from '../context/AuthContext';

export function AuthPage({ initialMode }: { initialMode: 'login' | 'register' }) {
  const { user, authReady, loginWithEmail, registerWithEmail, loginWithGoogle, sendPasswordReset } =
    useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (authReady && user) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
        navigate('/account');
      } else if (mode === 'register') {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        await registerWithEmail(name, email, password);
        setInfo(
          'Account created! We sent a verification link to your email address. Please verify your email before editing your saved address.'
        );
      } else {
        await sendPasswordReset(email);
        setInfo('Password reset email sent. Check your inbox for reset instructions.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (
        msg.includes('auth/invalid-credential') ||
        msg.includes('auth/wrong-password') ||
        msg.includes('auth/user-not-found')
      ) {
        setError('Invalid email or password. Please try again.');
      } else if (msg.includes('auth/invalid-email')) {
        setError('Please enter a valid email address.');
      } else if (msg.includes('auth/weak-password')) {
        setError('Please choose a stronger password (at least 6 characters).');
      } else if (msg.includes('auth/too-many-requests')) {
        setError('Too many attempts. Please wait a few minutes before trying again.');
      } else if (msg.includes('auth/email-already-in-use')) {
        setError('An account with this email already exists. Try signing in instead.');
      } else if (msg.includes('auth/operation-not-allowed')) {
        setError(
          'This sign-in provider is not yet enabled in Firebase Authentication Console. You can enable Email/Password or Google Sign-In in your Firebase project settings.'
        );
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate('/account');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (msg.includes('auth/popup-closed-by-user')) {
        setError('Google sign-in was closed before completion.');
      } else if (msg.includes('auth/unauthorized-domain')) {
        setError('This preview/deployment domain must be added to Firebase Authorized Domains.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageMeta
        title={mode === 'register' ? 'Create Account | Bloomora' : 'Sign In | Bloomora'}
        description="Sign in or create a Bloomora customer account to manage your saved details and track orders."
      />

      <div className="min-h-[82vh] bg-[#080611] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 p-8 space-y-6">
          <div className="space-y-2.5 text-center">
            <div className="flex justify-center">
              <BloomoraLogo size="md" />
            </div>
            <p className="text-xs text-[#E8C6F5] tracking-wide">Customer Portal</p>
            <h1 className="font-display text-3xl font-semibold text-white">
              {mode === 'login'
                ? 'Welcome Back'
                : mode === 'register'
                ? 'Create Your Account'
                : 'Reset Password'}
            </h1>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#080611] border border-[#C9BDD9]/12">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfo(null);
              }}
              className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-[#191233] text-white' : 'text-[#C9BDD9] hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setInfo(null);
              }}
              className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-[#191233] text-white' : 'text-[#C9BDD9] hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#080611] border border-rose-500/40 text-xs text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#080611] border border-[#9671C7]/45 text-xs text-[#E8C6F5]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#9671C7] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-name" className="block text-xs text-[#C9BDD9]">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm focus:outline-none focus:border-[#9671C7]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="block text-xs text-[#C9BDD9]">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm focus:outline-none focus:border-[#9671C7]"
              />
            </div>

            {mode !== 'reset' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="block text-xs text-[#C9BDD9]">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError(null);
                        setInfo(null);
                      }}
                      className="text-xs text-[#E8C6F5] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#080611] border border-[#C9BDD9]/20 text-white text-sm focus:outline-none focus:border-[#9671C7]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#9671C7] to-[#4169E1] hover:opacity-95 disabled:opacity-60 text-white text-sm font-medium transition-opacity cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          {mode !== 'reset' && (
            <>
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-[#C9BDD9]/12" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="px-3 bg-[#100B21] text-[#C9BDD9]/75">or continue with</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#080611] hover:bg-[#191233] border border-[#C9BDD9]/20 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Sign in with Google
              </button>
            </>
          )}

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-center text-xs text-[#E8C6F5] hover:underline cursor-pointer"
            >
              Back to Sign In
            </button>
          )}

          <p className="text-xs text-center text-[#C9BDD9]/75">
            By continuing, you agree to Bloomora's{' '}
            <Link to="/terms" className="text-[#E8C6F5] underline">
              Terms
            </Link>{' '}
            and{' '}
            <Link to="/privacy-policy" className="text-[#E8C6F5] underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}
