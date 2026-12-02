import '@testing-library/jest-dom';

import { useAuthStore } from './stores/auth';

afterEach(() => {
  localStorage.clear();
  useAuthStore.setState({ loading: true, token: null, user: null });
  jest.restoreAllMocks();
});
