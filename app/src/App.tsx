import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AndroidBackHandler } from './components/AndroidBackHandler';
import { AppStateProvider } from './context/AppStateContext';
import { ThemeProvider } from './context/ThemeContext';
import { AnalysingScreen } from './screens/AnalysingScreen';
import { AuthScreen } from './screens/AuthScreen';
import { BarcodeScannerScreen } from './screens/BarcodeScannerScreen';
import { CorrectAnalysisScreen } from './screens/CorrectAnalysisScreen';
import { DailyPlanScreen } from './screens/DailyPlanScreen';
import { DescribeMealScreen } from './screens/DescribeMealScreen';
import { ForgotPasswordScreen } from './screens/ForgotPasswordScreen';
import { GoalSelectionScreen } from './screens/GoalSelectionScreen';
import { HomeScreen } from './screens/HomeScreen';
import { HydrationScreen } from './screens/HydrationScreen';
import { MealDetailScreen } from './screens/MealDetailScreen';
import { MealResultScreen } from './screens/MealResultScreen';
import { NoFoodErrorScreen } from './screens/NoFoodErrorScreen';
import { ProfileSetupScreen } from './screens/ProfileSetupScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { ScannerScreen } from './screens/ScannerScreen';
import { SplashScreen } from './screens/SplashScreen';
import { WeightScreen } from './screens/WeightScreen';
import { WelcomeCarouselScreen } from './screens/WelcomeCarouselScreen';
import {
  AccountDeletionPage,
  FoodEditorScreen,
  FoodsScreen,
  GoalsScreen,
  PaywallScreen,
  PrivacyScreen,
  ProfileScreen,
  SettingsScreen,
  TermsScreen,
} from './screens/LibraryProfileScreens';

function AppRoutes() {
  return (
    <>
      <AndroidBackHandler />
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
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppStateProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AppStateProvider>
    </ThemeProvider>
  );
}

export default App;
