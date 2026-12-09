import { render, screen } from '@testing-library/react';
import App from './App';

test('explains the app and shows the install-MetaMask note when there is no wallet', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: /noticeboard/i })).toBeInTheDocument();
  expect(screen.getByText(/install metamask/i)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /words you might not know/i })).toBeInTheDocument();
});
