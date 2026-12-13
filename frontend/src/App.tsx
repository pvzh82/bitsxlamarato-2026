import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { LanguageProvider, useLanguage } from "./context/LanguageContext";
import RequireAuth from "./components/RequireAuth";
import HomeView from "./pages/HomeView";
import PatientListView from "./pages/PatientListView";
import PatientDetailView from "./pages/PatientDetailView";
import NewPatientView from "./pages/NewPatientView";
import FamilyViewStub from "./pages/FamilyViewStub";
import LoginView from "./pages/LoginView";
import SignupView from "./pages/SignupView";
import AppHeader from "./components/AppHeader";

function AppContent() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-[var(--color-bg)] font-sans text-[var(--color-text-base)]">
      <div className="ambient-bg" />
      <AppHeader />
      <main className="min-h-screen px-4 pb-24 pt-20 md:ml-64 md:px-8 md:pb-8 md:pt-8">
        <div className="mx-auto max-w-[1440px]">
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/login" element={<LoginView />} />
            <Route path="/signup" element={<SignupView />} />
            <Route
              path="/home"
              element={
                <RequireAuth>
                  <HomeView />
                </RequireAuth>
              }
            />
            <Route
              path="/patients"
              element={
                <RequireAuth>
                  <PatientListView />
                </RequireAuth>
              }
            />
            <Route
              path="/patients/new"
              element={
                <RequireAuth>
                  <NewPatientView />
                </RequireAuth>
              }
            />
            <Route
              path="/patients/:id"
              element={
                <RequireAuth>
                  <PatientDetailView />
                </RequireAuth>
              }
            />
            <Route path="/family-view" element={<FamilyViewStub />} />
          </Routes>
        </div>
        <p className="mx-auto mt-10 max-w-[1440px] text-center text-xs text-[var(--color-text-subtle)]">
          {t("footerDisclaimer")}
        </p>
      </main>
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;
