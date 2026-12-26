import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { HeaderBar } from '../components/HeaderBar';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { getLocalizedClientError } from '../lib/functionError';
import { MobileShell } from '../components/MobileShell';
import { useI18n } from '../i18n/useI18n';
import { LanguageSelector } from '../i18n/LanguageSelector';

export function ForgotPasswordScreen() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(window.location.search);
    return hash.get('type') === 'recovery' || query.has('code');
  });
  const [newPassword, setNewPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const client = getSupabaseClient();
    const { data } = client.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setSent(false);
        setError(null);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.includes('@')) {
      setError(t('auth.invalidEmail'));
      return;
    }
    setError(null);
    try {
      const client = getSupabaseClient();
      const { error: resetError } = await client.auth.resetPasswordForEmail(trimmed, {
        redirectTo: window.location.origin + '/mot-de-passe-oublie',
      });
      if (resetError) throw resetError;
      setSent(true);
    } catch (err) {
      setError(getLocalizedClientError(err, t, 'reset.sendFailed'));
    }
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError(t('auth.passwordLength'));
      return;
    }
    setUpdatingPassword(true);
    setError(null);
    try {
      const client = getSupabaseClient();
      const { data } = await client.auth.getSession();
      if (!data.session) throw new Error(t('reset.expired'));
      const { error: updateError } = await client.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;
      setPasswordUpdated(true);
      setNewPassword('');
      await client.auth.signOut({ scope: 'local' });
    } catch (updateError) {
      setError(getLocalizedClientError(updateError, t, 'reset.modify'));
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <div className="flex flex-col gap-6">
        <HeaderBar title={t('reset.title')} onBack={() => navigate('/connexion?mode=login')} right={<LanguageSelector />} />

        <div className="flex flex-col gap-1">
          <h2 className="text-headline-md text-ink">{t('reset.heading')}</h2>
          <p className="text-body-md text-ink-muted">
            {t('reset.description')}
          </p>
        </div>

        {!isSupabaseConfigured() && (
          <p role="alert" className="rounded-lg bg-error-soft text-error px-4 py-3 text-label-md">
            {t('reset.notConfigured')}
          </p>
        )}
        {recoveryMode ? (
          passwordUpdated ? (
            <div className="rounded-card bg-surface p-6 shadow-card flex flex-col items-center text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-accent-soft text-on-accent flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-headline-sm text-ink">{t('reset.updated')}</h3>
              <p className="text-body-md text-ink-muted">{t('reset.updatedBody')}</p>
              <button type="button" onClick={() => navigate('/connexion?mode=login')} className="w-full min-h-[48px] rounded-full bg-primary text-on-primary text-label-lg">{t('reset.goLogin')}</button>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-label-md text-ink">{t('reset.newPassword')}</span>
                <input type="password" minLength={8} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={t('auth.passwordMin')} className="w-full min-h-[48px] px-4 rounded-lg bg-surface border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none" />
              </label>
              {error && <p role="alert" className="rounded-lg bg-error-soft text-error px-4 py-3 text-label-md">{error}</p>}
              <button type="submit" disabled={updatingPassword || !isSupabaseConfigured()} className="w-full min-h-[52px] px-6 rounded-full bg-primary text-on-primary text-label-lg">{updatingPassword ? t('reset.modifying') : t('reset.modify')}</button>
            </form>
          )
        ) : sent ? (
          <div className="rounded-card bg-surface p-6 shadow-card flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-accent-soft text-on-accent flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="text-headline-sm text-ink">{t('reset.emailSent')}</h3>
            <p className="text-body-md text-ink-muted">
              {t('reset.emailNoticeBefore')} <strong><bdi dir="ltr">{email}</bdi></strong>{t('reset.emailNoticeAfter')}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-label-md text-ink">{t('auth.email')}</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('reset.emailPlaceholder')}
                dir="ltr"
                className="w-full min-h-[48px] px-4 rounded-lg bg-surface border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
              />
            </label>

            {error && (
              <p role="alert" className="rounded-lg bg-error-soft text-error px-4 py-3 text-label-md">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!isSupabaseConfigured()}
              className="w-full min-h-[52px] px-6 rounded-full bg-primary text-on-primary text-label-lg hover:opacity-90"
            >
              {t('reset.sendLink')}
            </button>
          </form>
        )}
      </div>

      <footer className="pb-2">
        <button
          type="button"
          onClick={() => navigate('/connexion?mode=login')}
          className="w-full min-h-[48px] px-6 rounded-full bg-surface text-ink border border-outline-variant text-label-lg"
        >
          {t('reset.returnLogin')}
        </button>
      </footer>
    </MobileShell>
  );
}
