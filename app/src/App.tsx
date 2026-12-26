import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AndroidBackHandler } from './components/AndroidBackHandler';
import { AppStateProvider } from './context/AppStateContext';
import { ThemeProvider } from './context/ThemeContext';
import { I18nProvider } from './i18n/I18nContext';
import { useI18n } from './i18n/useI18n';

const AnalysingScreen = lazy(() => import('./screens/AnalysingScreen').then((module) => ({ default: module.AnalysingScreen })));
const AuthScreen = lazy(() => import('./screens/AuthScreen').then((module) => ({ default: module.AuthScreen })));
const BarcodeScannerScreen = lazy(() => import('./screens/BarcodeScannerScreen').then((module) => ({ default: module.BarcodeScannerScreen })));
const CorrectAnalysisScreen = lazy(() => import('./screens/CorrectAnalysisScreen').then((module) => ({ default: module.CorrectAnalysisScreen })));
const DailyPlanScreen = lazy(() => import('./screens/DailyPlanScreen').then((module) => ({ default: module.DailyPlanScreen })));
const DescribeMealScreen = lazy(() => import('./screens/DescribeMealScreen').then((module) => ({ default: module.DescribeMealScreen })));
const ForgotPasswordScreen = lazy(() => import('./screens/ForgotPasswordScreen').then((module) => ({ default: module.ForgotPasswordScreen })));
const GoalSelectionScreen = lazy(() => import('./screens/GoalSelectionScreen').then((module) => ({ default: module.GoalSelectionScreen })));
const HomeScreen = lazy(() => import('./screens/HomeScreen').then((module) => ({ default: module.HomeScreen })));
const HydrationScreen = lazy(() => import('./screens/HydrationScreen').then((module) => ({ default: module.HydrationScreen })));
const MealDetailScreen = lazy(() => import('./screens/MealDetailScreen').then((module) => ({ default: module.MealDetailScreen })));
const MealResultScreen = lazy(() => import('./screens/MealResultScreen').then((module) => ({ default: module.MealResultScreen })));
const NoFoodErrorScreen = lazy(() => import('./screens/NoFoodErrorScreen').then((module) => ({ default: module.NoFoodErrorScreen })));
const ProfileSetupScreen = lazy(() => import('./screens/ProfileSetupScreen').then((module) => ({ default: module.ProfileSetupScreen })));
const ProgressScreen = lazy(() => import('./screens/ProgressScreen').then((module) => ({ default: module.ProgressScreen })));
const ScannerScreen = lazy(() => import('./screens/ScannerScreen').then((module) => ({ default: module.ScannerScreen })));
const SplashScreen = lazy(() => import('./screens/SplashScreen').then((module) => ({ default: module.SplashScreen })));
const WeightScreen = lazy(() => import('./screens/WeightScreen').then((module) => ({ default: module.WeightScreen })));
const WelcomeCarouselScreen = lazy(() => import('./screens/WelcomeCarouselScreen').then((module) => ({ default: module.WelcomeCarouselScreen })));

const AccountDeletionPage = lazy(() => import('./screens/LibraryProfileScreens').then((module) => ({ default: module.AccountDeletionPage })));
const FoodEditorScreen = lazy(() => import('./screens/LibraryProfileScreens').then((module) => ({ default: module.FoodEditorScreen })));
const FoodsScreen = lazy(() => import('./screens/LibraryProfileScreens').then((module) => ({ default: module.FoodsScreen })));
const GoalsScreen = lazy(() => import('./screens/LibraryProfileScreens').then((module) => ({ default: module.GoalsScreen })));
const PaywallScreen = lazy(() => import('./screens/LibraryProfileScreens').then((module) => ({ default: module.PaywallScreen })));
const PrivacyScreen = lazy(() => import('./screens/LibraryProfileScreens').then((module) => ({ default: module.PrivacyScreen })));
const ProfileScreen = lazy(() => import('./screens/LibraryProfileScreens').then((module) => ({ default: module.ProfileScreen })));
const SettingsScreen = lazy(() => import('./screens/LibraryProfileScreens').then((module) => ({ default: module.SettingsScreen })));
const TermsScreen = lazy(() => import('./screens/LibraryProfileScreens').then((module) => ({ default: module.TermsScreen })));

function AppRoutes() {
  const { t } = useI18n();
  return (
    <>
      <AndroidBackHandler />
      <Suspense fallback={<div role="status" aria-live="polite" className="min-h-[100dvh] flex items-center justify-center bg-bg text-ink">{t('common.loading')}</div>}>
      <Routes>
        <Route path="/" element={<SplashScreen />} />
        <Route path="/bienvenue" element={<WelcomeCarouselScreen />} />
        <Route path="/onboarding/profil" element={<ProfileSetupScreen />} />
        <Route path="/onboarding/objectif" element={<GoalSelectionScreen />} />
        <Route path="/onboarding/plan" element={<DailyPlanScreen />} />
        <Route path="/connexion" element={<AuthScreen />} />
        <Route path="/mot-de-passe-oublie" element={<ForgotPasswordScreen />} />

        <Route path="/scanner" element={<ScannerScreen />} />
        <Route path="/scanner/code-barres" element={<BarcodeScannerScreen />} />
        <Route path="/decrire" element={<DescribeMealScreen />} />
        <Route path="/analyse" element={<AnalysingScreen />} />
        <Route path="/resultat" element={<MealResultScreen />} />
        <Route path="/corriger" element={<CorrectAnalysisScreen />} />
        <Route path="/erreur-scan" element={<NoFoodErrorScreen />} />

        <Route path="/accueil" element={<HomeScreen />} />
        <Route path="/repas/:id" element={<MealDetailScreen />} />
        <Route path="/hydratation" element={<HydrationScreen />} />
        <Route path="/progres" element={<ProgressScreen />} />
        <Route path="/poids" element={<WeightScreen />} />

        <Route path="/aliments" element={<FoodsScreen />} />
        <Route path="/aliments/nouveau" element={<FoodEditorScreen />} />
        <Route path="/profil" element={<ProfileScreen />} />
        <Route path="/objectifs" element={<GoalsScreen />} />
        <Route path="/parametres" element={<SettingsScreen />} />
        <Route path="/confidentialite" element={<PrivacyScreen />} />
        <Route path="/conditions" element={<TermsScreen />} />
        <Route path="/abonnement" element={<PaywallScreen />} />
        <Route path="/suppression-compte" element={<AccountDeletionPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </>
  );
}

function App() {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AppStateProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AppStateProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

export default App;
