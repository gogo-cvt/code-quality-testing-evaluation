import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';

import { useAuthStore } from './stores/auth';

afterEach(() => {
  cleanup();
  localStorage.clear();
  useAuthStore.setState({ loading: true, token: null, user: null });
  jest.restoreAllMocks();
});
