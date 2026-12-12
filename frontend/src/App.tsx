import { Routes, Route, Navigate } from 'react-router-dom';
import HomeView from './pages/HomeView';
import PatientListView from './pages/PatientListView';
import PatientDetailView from './pages/PatientDetailView';
import NewPatientView from './pages/NewPatientView';
import FamilyViewStub from './pages/FamilyViewStub';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/home" element={<HomeView />} />
      <Route path="/patients" element={<PatientListView />} />
      <Route path="/patients/new" element={<NewPatientView />} />
      <Route path="/patients/:id" element={<PatientDetailView />} />
      <Route path="/family-view" element={<FamilyViewStub />} />
    </Routes>
  );
}

export default App;
