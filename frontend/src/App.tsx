import { Routes, Route, Navigate } from "react-router-dom";
import HomeView from "./pages/HomeView";
import PatientListView from "./pages/PatientListView";
import PatientDetailView from "./pages/PatientDetailView";
import NewPatientView from "./pages/NewPatientView";
import FamilyViewStub from "./pages/FamilyViewStub";
import AppHeader from "./components/AppHeader";

function App() {
  return (
    <div className="min-h-screen font-sans text-neutral-100">
      <div className="ambient-bg" />
      <div className="mx-auto max-w-[1680px] p-4">
        <AppHeader />
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomeView />} />
          <Route path="/patients" element={<PatientListView />} />
          <Route path="/patients/new" element={<NewPatientView />} />
          <Route path="/patients/:id" element={<PatientDetailView />} />
          <Route path="/family-view" element={<FamilyViewStub />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
