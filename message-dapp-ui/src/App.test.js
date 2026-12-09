import { render, screen } from '@testing-library/react';
import App from './App';

test('shows the title and the install-MetaMask note when there is no wallet', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /message dapp/i })).toBeInTheDocument();
  expect(screen.getByText(/install metamask/i)).toBeInTheDocument();
});
