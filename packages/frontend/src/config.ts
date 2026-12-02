export const apiUrl = (process.env.REACT_APP_API_URL?.trim() || 'http://localhost:3001/api').replace(/\/+$/, '');
