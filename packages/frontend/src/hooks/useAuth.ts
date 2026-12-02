import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuthStore } from '../stores/auth';

export const useAuth = () => {
  const { clear, loading, refresh, save, user } = useAuthStore();
  const navigate = useNavigate();

  useEffect(refresh, [refresh]);

  const login: typeof save = (token, userData) => {
    try {
      save(token, userData);
    } catch (error) {
      console.error('Failed to save auth data:', error);
    }
  };

  const logout = () => {
    clear();
    navigate('/login');
  };

  return { loading, login, logout, user };
};
