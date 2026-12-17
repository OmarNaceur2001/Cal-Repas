import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { MobileShell } from '../components/MobileShell';
import { useAppState } from '../context/AppStateContext';
import { isSupabaseConfigured } from '../lib/supabase';

export function AuthScreen() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { authenticateWithPassword, signInWithGoogle, authError } = useAppState();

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
      setError('Indique une adresse e-mail valide.');
      return;
    }
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const result = await authenticateWithPassword({ email: trimmed, password, isSignUp: !isLogin });
      if (result.needsEmailConfirmation) {
        setNotice('Compte créé. Vérifie ta boîte e-mail et confirme ton adresse avant de te connecter.');
        return;
      }
      navigate('/accueil', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'L’authentification a échoué.');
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
      setError(err instanceof Error ? err.message : 'La connexion Google a échoué.');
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
            aria-label="Retour"
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-full bg-surface text-ink border border-outline-variant"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          {!isLogin && <span className="text-label-md text-ink-muted tabular-nums">6/6</span>}
        </header>

        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg-mobile text-ink">
            {isLogin ? 'Bon retour sur CalRepas' : 'Enregistre ton profil'}
          </h1>
          <p className="text-body-md text-ink-muted">
            {isLogin
              ? 'Connecte-toi pour retrouver tes repas et ta progression.'
              : 'Crée ton compte pour sauvegarder tes repas et synchroniser tes progrès.'}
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
            <span className="text-label-lg">Continuer avec Google</span>
          </button>
        </section>

        <div className="flex items-center gap-4">
          <div className="flex-1 h-px bg-outline-variant" />
          <span className="text-label-md text-ink-muted">ou par e-mail</span>
          <div className="flex-1 h-px bg-outline-variant" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-label-md text-ink">Adresse e-mail</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="prenom@exemple.fr"
              autoComplete="email"
              className="w-full min-h-[48px] px-4 rounded-lg bg-surface border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-label-md text-ink">Mot de passe</span>
              {isLogin && (
                <button
                  type="button"
                  onClick={() => navigate('/mot-de-passe-oublie')}
                  className="text-label-md text-ink underline"
                >
                  Mot de passe oublié ?
                </button>
              )}
            </div>
            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 caractères minimum"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                className="w-full min-h-[48px] pl-4 pr-12 rounded-lg bg-surface border border-outline-variant text-body-md text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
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
              {error ?? authError}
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
            {loading ? 'Connexion…' : isLogin ? 'Se connecter' : 'Créer mon compte'}
          </button>
        </form>
      </div>

      <footer className="pt-6 pb-2 text-center">
        <p className="text-label-md text-ink-muted">
          {isLogin ? 'Pas encore de compte ?' : 'Déjà inscrit ?'}{' '}
          <button
            type="button"
            onClick={() => {
              setIsLogin((v) => !v);
              setError(null);
              setNotice(null);
            }}
            className="font-semibold text-ink underline min-h-[32px]"
          >
            {isLogin ? 'Créer un compte' : 'Se connecter'}
          </button>
        </p>
      </footer>
    </MobileShell>
  );
}
