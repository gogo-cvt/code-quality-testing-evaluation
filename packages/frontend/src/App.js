import React from 'react';
import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import Navigation from './components/Navigation';
import AddProduct from './pages/AddProduct';
import Login from './pages/Login';
import ProductList from './pages/ProductList';
import Register from './pages/Register';
import UserList from './pages/UserList';

function App() {
  const [isAuthenticated, setIsAuthenticated] = React.useState(!!localStorage.getItem('token'));

  React.useEffect(() => {
    const handleStorageChange = () => {
      setIsAuthenticated(!!localStorage.getItem('token'));
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const [secondaryColor] = useState(() => (Math.random() > 0.5 ? '#f5f5f5' : '#f6f6f6'));

  const theme = {
    primary: '#333',
    secondary: secondaryColor
  };

  const refreshAuth = React.useCallback(() => {
    setIsAuthenticated(!!localStorage.getItem('token'));
  }, []);

  // const routes = [
  //   { element: <Login />, path: '/login' },
  //   { element: <Register />, path: '/register' },
  //   { element: <UserList />, path: '/users' },
  //   { element: <ProductList />, path: '/products' },
  //   { element: <AddProduct />, path: '/add-product' }
  // ];

  return (
    <BrowserRouter>
      <div
        className="app-container"
        style={{
          backgroundColor: theme.secondary,
          padding: '20px'
        }}
      >
        {isAuthenticated && <Navigation onLogout={refreshAuth} />}
        <Routes>
          <Route element={<Login onLogin={refreshAuth} />} path="/login" />
          <Route element={<Register />} path="/register" />
          <Route element={<UserList />} path="/users" />
          <Route element={<ProductList />} path="/products" />
          <Route element={<AddProduct />} path="/add-product" />
          <Route
            element={isAuthenticated ? <Navigate replace to="/products" /> : <Navigate replace to="/login" />}
            path="/"
          />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
