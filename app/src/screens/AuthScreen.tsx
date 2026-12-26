import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/useAppState';
import { isSupabaseConfigured } from '../lib/supabase';
import { getLocalizedClientError } from '../lib/functionError';
import { useI18n } from '../i18n/useI18n';
import { LanguageSelector } from '../i18n/LanguageSelector';

export function AuthScreen() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { authenticateWithPassword, signInWithGoogle, authError } = useAppState();
  const { t } = useI18n();

  const [isLogin, setIsLogin] = useState(searchParams.get('mode') === 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError(t('auth.invalidEmail'));
      return;
    }
    if (password.length < 8) {
      setError(t('auth.passwordLength'));
      return;
    }
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const result = await authenticateWithPassword({ email: trimmed, password, isSignUp: !isLogin });
      if (result.needsEmailConfirmation) {
        setNotice(t('auth.createdNotice'));
        return;
      }
      navigate('/accueil', { replace: true });
    } catch (err) {
      setError(getLocalizedClientError(err, t, isLogin ? 'auth.failed' : 'auth.createFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(getLocalizedClientError(err, t, 'auth.googleFailed'));
      setLoading(false);
    }
  };

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <div className="flex flex-col gap-6">
        <header className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => navigate(isLogin ? '/bienvenue' : '/onboarding/plan')}
            aria-label={t('common.back')}
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-full bg-surface text-ink border border-outline-variant"
          >
            <ArrowLeft className="directional-back w-5 h-5" aria-hidden="true" />
          </button>
          <div className="flex flex-col items-end gap-1">
            <LanguageSelector />
            {!isLogin && <span className="text-label-md text-ink-muted tabular-nums">6/6</span>}
          </div>
        </header>

        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg-mobile text-ink">
            {isLogin ? t('auth.welcomeBack') : t('auth.saveProfile')}
          </h1>
          <p className="text-body-md text-ink-muted">
            {isLogin
              ? t('auth.loginDescription')
              : t('auth.registerDescription')}
          </p>
        </div>

        {/* Google Sign-In only (Apple Sign-In removed for Android) */}
        <section className="flex flex-col gap-2">
          <button
            type="button"
            disabled={loading || !isSupabaseConfigured()}
            onClick={handleGoogleSignIn}
            className="w-full min-h-[52px] px-6 rounded-full bg-surface text-ink border border-outline-variant flex items-center justify-center gap-2 hover:bg-surface-low transition-colors duration-120"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.25 0-6.01-2.2-7-5.16H1.01v3.14C3.05 21.2 7.21 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5 14.01c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.15H1.01C.37 7.43 0 8.88 0 10.41c0 1.53.37 2.98 1.01 4.26l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.01 6.85l3.99 3.14c.99-2.96 3.75-5.24 7-5.24z"
              />
            </svg>
            <span className="text-label-lg">{t('auth.google')}</span>
          </button>
        </section>

        <div className="flex items-center gap-4">
          <div className="flex-1 h-px bg-outline-variant" />
          <span className="text-label-md text-ink-muted">{t('auth.orEmail')}</span>
          <div className="flex-1 h-px bg-outline-variant" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-label-md text-ink">{t('auth.email')}</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('reset.emailPlaceholder')}
              dir="ltr"
              autoComplete="email"
              className="w-full min-h-[48px] px-4 rounded-lg bg-surface border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-label-md text-ink">{t('auth.password')}</span>
              {isLogin && (
                <button
                  type="button"
                  onClick={() => navigate('/mot-de-passe-oublie')}
                  className="text-label-md text-ink underline"
                >
                  {t('auth.forgotPassword')}
                </button>
              )}
            </div>
            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.passwordMin')}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                className="w-full min-h-[48px] pl-4 pr-12 rounded-lg bg-surface border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                className="absolute right-1 w-[44px] h-[44px] flex items-center justify-center text-ink-muted"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Eye className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </label>

          {(error || authError) && (
            <p role="alert" className="rounded-lg bg-error-soft text-error px-4 py-3 text-label-md">
              {error ?? getLocalizedClientError(authError, t, 'auth.failed')}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-lg bg-accent-soft text-on-accent px-4 py-3 text-label-md">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !isSupabaseConfigured()}
            className="w-full inline-flex items-center justify-center min-h-[52px] px-6 rounded-full bg-primary text-on-primary hover:opacity-90 active:scale-[0.98] transition-transform duration-120 text-label-lg mt-1"
          >
            {loading ? t('common.loading') : isLogin ? t('auth.signIn') : t('auth.createAccount')}
          </button>
        </form>
      </div>

      <footer className="pt-6 pb-2 text-center">
        <p className="text-label-md text-ink-muted">
          {isLogin ? t('auth.noAccount') : t('auth.alreadyRegistered')}{' '}
          <button
            type="button"
            onClick={() => {
              setIsLogin((v) => !v);
              setError(null);
              setNotice(null);
            }}
            className="font-semibold text-ink underline min-h-[32px]"
          >
            {isLogin ? t('auth.createShort') : t('auth.signIn')}
          </button>
        </p>
      </footer>
    </MobileShell>
  );
}
