import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import RequireAuth from "./components/RequireAuth";
import HomeView from "./pages/HomeView";
import PatientListView from "./pages/PatientListView";
import PatientDetailView from "./pages/PatientDetailView";
import NewPatientView from "./pages/NewPatientView";
import FamilyViewStub from "./pages/FamilyViewStub";
import LoginView from "./pages/LoginView";
import SignupView from "./pages/SignupView";
import AppHeader from "./components/AppHeader";

function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen font-sans text-neutral-100">
        <div className="ambient-bg" />
        <div className="mx-auto max-w-[1680px] p-4">
          <AppHeader />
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
      </div>
    </AuthProvider>
  );
}

export default App;
