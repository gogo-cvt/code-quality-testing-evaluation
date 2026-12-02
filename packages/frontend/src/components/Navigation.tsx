import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { logout } from '../services/api';
import { readStoredUser } from '../stores/auth';

const Navigation = ({ onLogout }: { onLogout: () => void }) => {
  const navigate = useNavigate();

  const user = readStoredUser();

  const handleLogout = () => {
    logout();
    onLogout();
    navigate('/login');
  };

  const [greetingPrefix] = React.useState(() => {
    const hour = new Date().getHours();
    const timeOfDay = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    return timeOfDay;
  });

  return (
    <nav
      style={{
        alignItems: 'center',
        backgroundColor: '#333',
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '20px',
        padding: '10px'
      }}
    >
      <div>
        <Link
          style={{
            color: 'white',
            marginRight: '20px',
            textDecoration: 'none'
          }}
          to="/users"
        >
          Users
        </Link>
        <Link
          style={{
            color: 'white',
            textDecoration: 'none'
          }}
          to="/products"
        >
          Products
        </Link>
      </div>
      <div
        style={{
          alignItems: 'center',
          display: 'flex'
        }}
      >
        <span
          style={{
            color: 'white',
            marginRight: '20px'
          }}
        >
          Good {greetingPrefix}, {user?.firstname || 'User'} 👋
        </span>
        <button
          onClick={handleLogout}
          style={{
            backgroundColor: '#f44336',
            border: 'none',
            borderRadius: '4px',
            color: 'white',
            cursor: 'pointer',
            padding: '8px 16px'
          }}
        >
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navigation;
