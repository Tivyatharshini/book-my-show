import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { useAuthStore } from './context/authStore';

// Lazy load pages
const HomePage = React.lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const MoviesPage = React.lazy(() =>
  import('./pages/MoviesPage').then((m) => ({ default: m.MoviesPage }))
);
const SeatSelectionPage = React.lazy(() =>
  import('./pages/SeatSelectionPage').then((m) => ({ default: m.SeatSelectionPage }))
);

function App() {
  const { initAuth, isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initAuth();
    setLoading(false);
  }, []);

  if (loading) {
    return <div className="text-center py-20">Loading...</div>;
  }

  return (
    <Router>
      <Navbar />
      <Routes>
        <Route
          path="/"
          element={
            <React.Suspense fallback={<div>Loading...</div>}>
              <HomePage />
            </React.Suspense>
          }
        />
        <Route
          path="/movies"
          element={
            <React.Suspense fallback={<div>Loading...</div>}>
              <MoviesPage />
            </React.Suspense>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/seats"
          element={
            isAuthenticated ? (
              <React.Suspense fallback={<div>Loading...</div>}>
                <SeatSelectionPage />
              </React.Suspense>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
      </Routes>
      <ToastContainer
        position="bottom-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
    </Router>
  );
}

export default App;
