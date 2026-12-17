import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { HeaderBar } from '../components/HeaderBar';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { MobileShell } from '../components/MobileShell';

export function ForgotPasswordScreen() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(window.location.search);
    if (hash.get('type') === 'recovery' || query.has('code')) {
      setRecoveryMode(true);
      setSent(false);
    }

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
      setError('Indique une adresse e-mail valide.');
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
      setError(err instanceof Error ? err.message : 'Impossible d’envoyer le lien de réinitialisation.');
    }
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    setUpdatingPassword(true);
    setError(null);
    try {
      const client = getSupabaseClient();
      const { data } = await client.auth.getSession();
      if (!data.session) throw new Error('Le lien de réinitialisation a expiré. Demande un nouveau lien.');
      const { error: updateError } = await client.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;
      setPasswordUpdated(true);
      setNewPassword('');
      await client.auth.signOut({ scope: 'local' });
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Impossible de modifier le mot de passe.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <MobileShell className="px-5 py-6 justify-between">
      <div className="flex flex-col gap-6">
        <HeaderBar title="Mot de passe oublié" onBack={() => navigate('/connexion?mode=login')} />

        <div className="flex flex-col gap-1">
          <h2 className="text-headline-md text-ink">Réinitialiser ton mot de passe</h2>
          <p className="text-body-md text-ink-muted">
            Saisis ton adresse e-mail pour recevoir un lien de réinitialisation.
          </p>
        </div>

        {!isSupabaseConfigured() && (
          <p role="alert" className="rounded-lg bg-error-soft text-error px-4 py-3 text-label-md">
            Supabase n’est pas configuré. Vérifie app/.env.local.
          </p>
        )}
        {recoveryMode ? (
          passwordUpdated ? (
            <div className="rounded-card bg-surface p-6 shadow-card flex flex-col items-center text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-accent-soft text-on-accent flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-headline-sm text-ink">Mot de passe modifié</h3>
              <p className="text-body-md text-ink-muted">Tu peux maintenant te connecter avec ton nouveau mot de passe.</p>
              <button type="button" onClick={() => navigate('/connexion?mode=login')} className="w-full min-h-[48px] rounded-full bg-primary text-on-primary text-label-lg">Aller à la connexion</button>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-label-md text-ink">Nouveau mot de passe</span>
                <input type="password" minLength={8} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="8 caractères minimum" className="w-full min-h-[48px] px-4 rounded-lg bg-surface border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none" />
              </label>
              {error && <p role="alert" className="rounded-lg bg-error-soft text-error px-4 py-3 text-label-md">{error}</p>}
              <button type="submit" disabled={updatingPassword || !isSupabaseConfigured()} className="w-full min-h-[52px] px-6 rounded-full bg-primary text-on-primary text-label-lg">{updatingPassword ? 'Modification…' : 'Modifier le mot de passe'}</button>
            </form>
          )
        ) : sent ? (
          <div className="rounded-card bg-surface p-6 shadow-card flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-accent-soft text-on-accent flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="text-headline-sm text-ink">E-mail envoyé</h3>
            <p className="text-body-md text-ink-muted">
              Si un compte existe pour <strong>{email}</strong>, tu recevras les instructions par e-mail.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-label-md text-ink">Adresse e-mail</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom@exemple.fr"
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
              Envoyer le lien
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
          Retour à la connexion
        </button>
      </footer>
    </MobileShell>
  );
}
