import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import ErrorBoundary from './components/ErrorBoundary';
import Navigation from './components/Navigation';
import AddProduct from './pages/AddProduct';
import Login from './pages/Login';
import ProductList from './pages/ProductList';
import Register from './pages/Register';
import UserList from './pages/UserList';
import { useAuthStore } from './stores/auth';

export default function App() {
  return (
    <ErrorBoundary>
      <AppRoutes />
    </ErrorBoundary>
  );
}

function AppRoutes() {
  const { loading, refresh, token } = useAuthStore();
  const isAuthenticated = Boolean(token);

  React.useEffect(() => {
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [refresh]);

  return (
    <BrowserRouter>
      <div
        className="app-container"
        style={{
          backgroundColor: '#f5f5f5',
          padding: '20px'
        }}
      >
        {isAuthenticated && <Navigation onLogout={refresh} />}
        <main>
          <Routes>
            <Route element={<Login onLogin={refresh} />} path="/login" />
            <Route element={<Register />} path="/register" />
            <Route element={<UserList />} path="/users" />
            <Route element={<ProductList />} path="/products" />
            <Route element={<AddProduct />} path="/add-product" />
            <Route
              element={loading ? null : <Navigate replace to={isAuthenticated ? '/products' : '/login'} />}
              path="/"
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
