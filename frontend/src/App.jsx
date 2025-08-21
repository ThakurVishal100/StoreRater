import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import Navbar from './pages/Navbar';
import LoginPage from './pages/Login';
import RegisterPage from './pages/Register';
import StoreListPage from './pages/StoreList';
import AdminDashboard from './pages/AdminDashboard';
import StoreOwnerDashboard from './pages/StoreOwnerDashboard';
import UpdatePassword from './pages/UpdatePassword';
import ForgotPassword from './pages/ForgotPassword'; // Import the new component
import Footer from './pages/Footer';

function PrivateRoute({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" />;
}

function RoleBasedRoute({ children, role }) {
    const { user } = useAuth();
    if (!user || user.role !== role) {
        return <Navigate to="/login" />;
    }
    return children;
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen bg-gray-50">
          <Navbar />
          <main className="flex-grow container mx-auto p-4">
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPassword />} /> {/* Add the new route */}
              
              {/* Private Routes for Normal Users */}
              <Route path="/stores" element={<PrivateRoute><StoreListPage /></PrivateRoute>} />
              <Route path="/update-password" element={<PrivateRoute><UpdatePassword /></PrivateRoute>} />

              {/* Role-based Private Routes */}
              <Route path="/admin" element={
                <RoleBasedRoute role="System Administrator">
                  <AdminDashboard />
                </RoleBasedRoute>
              } />
              <Route path="/dashboard" element={
                <RoleBasedRoute role="Store Owner">
                  <StoreOwnerDashboard />
                </RoleBasedRoute>
              } />

              {/* Fallback Route */}
              <Route path="/" element={<Navigate to="/stores" />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
      <ToastContainer position="bottom-right" autoClose={5000} hideProgressBar={false} />
    </AuthProvider>
  );
}

export default App;
