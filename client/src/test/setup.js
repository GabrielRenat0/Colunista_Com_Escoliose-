import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// O jsdom não implementa a rolagem (usada pelo ScrollToTop).
window.scrollTo = () => {};

afterEach(() => {
  cleanup();
  localStorage.clear();
});
