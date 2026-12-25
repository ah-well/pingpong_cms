import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/Login';
import Layout from './pages/Layout';
import FaultList from './pages/FaultList';
import FaultEdit from './pages/FaultEdit';
import Categories from './pages/Categories';
import Symptoms from './pages/Symptoms';
import { auth } from './api';

function RequireAuth({ children }: { children: React.ReactNode }) {
  if (!auth.token()) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function AppRoot() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/faults" replace />} />
        <Route path="faults" element={<FaultList />} />
        <Route path="faults/new" element={<FaultEdit />} />
        <Route path="faults/:id" element={<FaultEdit />} />
        <Route path="categories" element={<Categories />} />
        <Route path="symptoms" element={<Symptoms />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
