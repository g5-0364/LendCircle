// App.jsx — decides which page to show for each URL.
//
//   /login       -> LoginPage   (only when logged out)
//   /dashboard   -> DashboardPage
//   /new-loan    -> NewLoanPage
//   /risk-score  -> RiskScorePage
//   /admin       -> AdminPage
//
// If nobody is logged in, every page redirects to /login (a "protected
// route"). If someone is logged in, /login redirects to /dashboard.
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Sidebar from './components/Sidebar.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import NewLoanPage from './pages/NewLoanPage.jsx';
import RiskScorePage from './pages/RiskScorePage.jsx';
import AdminPage from './pages/AdminPage.jsx';

// The layout for logged-in pages: sidebar on the left, the page on the
// right. <Outlet /> is where React Router puts the current page.
function ProtectedLayout() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />}
      />

      <Route element={<ProtectedLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/new-loan" element={<NewLoanPage />} />
        <Route path="/risk-score" element={<RiskScorePage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Route>

      {/* any other URL goes to the dashboard (or login, if logged out) */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
