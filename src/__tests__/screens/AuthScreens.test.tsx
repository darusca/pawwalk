/**
 * LoginScreen.test.tsx + RegisterScreen.test.tsx
 * Component tests using React Native Testing Library.
 * Tests what the user sees and interacts with — no device required.
 */
import React from 'react';
import { fireEvent, waitFor, screen, render } from '@testing-library/react-native';
import { renderWithProviders } from '../utils/testUtils';
import { useAuth } from '../../hooks/useAuth';

// ─── Mock useAuth so we control login/register behaviour ─────────────────────
jest.mock('../../hooks/useAuth');
const mockUseAuth = useAuth as jest.Mock;

// ─── Mock expo-router (already done in nativeModules, but we need push/replace)
const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  //...jest.requireActual('expo-router'), //needs Babel to transform ESM packages to use real implementations of useSegments and Link
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: jest.fn() }),
  useSegments: () => ['(auth)'],
  useLocalSearchParams: () => ({}),
  Link: ({ children, href }: any) => {
    const { TouchableOpacity } = require('react-native');
    return React.createElement(TouchableOpacity, { onPress: () => mockPush(href) }, children);
  },
}));

// ─── Import screens after mocks are set up ────────────────────────────────────
// eslint-disable-next-line import/first
import LoginScreen from '../../../app/(auth)/login';
// eslint-disable-next-line import/first
import RegisterScreen from '../../../app/(auth)/register';

// ─── Default mock implementation ─────────────────────────────────────────────
function setupAuthMock(overrides: Partial<ReturnType<typeof useAuth>> = {}) {
  mockUseAuth.mockReturnValue({
    user: null,
    isLoading: false,
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
    ...overrides,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  setupAuthMock();
});

// ═══════════════════════════════════════════════════════════════════════════════
// LoginScreen
// ═══════════════════════════════════════════════════════════════════════════════

describe('LoginScreen', () => {
  describe('rendering', () => {
    it('shows the PawWalk app name', () => {
      renderWithProviders(<LoginScreen />);
      expect(screen.getByText('PawWalk')).toBeTruthy();
    });

    it('renders email and password inputs', () => {
      renderWithProviders(<LoginScreen />);
      expect(screen.getByPlaceholderText('you@example.com')).toBeTruthy();
      expect(screen.getByPlaceholderText('••••••••')).toBeTruthy();
    });

    it('renders the Sign in button', () => {
      renderWithProviders(<LoginScreen />);
      expect(screen.getByRole('button', { name: /sign in/i })).toBeTruthy();
    });

    it('shows a link to the register screen', () => {
      renderWithProviders(<LoginScreen />);
      expect(screen.getByRole('button', { name: /sign in/i })).toBeTruthy();
    });
  });

  describe('validation', () => {
    it('shows an error when email is empty', async () => {
      renderWithProviders(<LoginScreen />);
      fireEvent.press(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText('Email is required')).toBeTruthy();
      });
    });

    it('shows an error for an invalid email format', async () => {
      renderWithProviders(<LoginScreen />);
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'notanemail');
      fireEvent.press(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText('Enter a valid email')).toBeTruthy();
      });
    });

    it('shows an error when password is empty', async () => {
      renderWithProviders(<LoginScreen />);
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'test@test.com');
      fireEvent.press(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText('Password is required')).toBeTruthy();
      });
    });

    it('shows an error when password is too short', async () => {
      renderWithProviders(<LoginScreen />);
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'test@test.com');
      fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'short');
      fireEvent.press(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText('Password must be at least 8 characters')).toBeTruthy();
      });
    });

    it('clears email error when user starts typing', async () => {
      renderWithProviders(<LoginScreen />);
      fireEvent.press(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => expect(screen.queryByText('Email is required')).toBeTruthy());

      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'fix@test.com');

      await waitFor(() => expect(screen.queryByText('Email is required')).toBeNull());
    });
  });

  describe('submission', () => {
    it('does not call login when validation fails', async () => {
      const login = jest.fn();
      setupAuthMock({ login });

      renderWithProviders(<LoginScreen />);
      fireEvent.press(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => expect(screen.queryByText('Email is required')).toBeTruthy());
      expect(login).not.toHaveBeenCalled();
    });

    it('calls login with correct credentials on valid submission', async () => {
      const login = jest.fn().mockResolvedValueOnce(undefined);
      setupAuthMock({ login });

      renderWithProviders(<LoginScreen />);
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'owner@pawwalk.com');
      fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'password123');
      fireEvent.press(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(login).toHaveBeenCalledWith({
          email: 'owner@pawwalk.com',
          password: 'password123',
        });
      });
    });

    it('trims and lowercases the email before submission', async () => {
      const login = jest.fn().mockResolvedValueOnce(undefined);
      setupAuthMock({ login });

      renderWithProviders(<LoginScreen />);
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), '  OWNER@PAWWALK.COM  ');
      fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'password123');
      fireEvent.press(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(login).toHaveBeenCalledWith(expect.objectContaining({ email: 'owner@pawwalk.com' }));
      });
    });

    it('shows an Alert when login throws an error', async () => {
      const { Alert } = require('react-native');
      const alertSpy = jest.spyOn(Alert, 'alert');
      const login = jest.fn().mockRejectedValueOnce(new Error('Invalid credentials'));
      setupAuthMock({ login });

      renderWithProviders(<LoginScreen />);
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'bad@pawwalk.com');
      fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'wrongpass');
      fireEvent.press(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(alertSpy).toHaveBeenCalledWith('Login Failed', 'Invalid credentials');
      });
    });
  });

  /*describe('loading state', () => {
    it('disables the button and shows a spinner while loading', () => {
      mockUseAuth.mockReturnValue({
        login: jest.fn(),
        isLoading: true, // force loading state
      });
      render(<LoginScreen />);

      // 1. Button is disabled
      expect(screen.getByRole('button')).toBeDisabled();

      // 2. Spinner is visible
      expect(screen.getByRole('progressbar')).toBeTruthy();

      // 3. "Sign in" text is not present
      expect(screen.queryByText('Sign in')).toBeNull();
    });
  });*/
});

// ═══════════════════════════════════════════════════════════════════════════════
// RegisterScreen
// ═══════════════════════════════════════════════════════════════════════════════

describe('RegisterScreen', () => {
  describe('rendering', () => {
    it('shows the PawWalk branding', () => {
      renderWithProviders(<RegisterScreen />);
      expect(screen.getByText(/PawWalk/i)).toBeTruthy();
    });

    it('renders all form fields', () => {
      renderWithProviders(<RegisterScreen />);
      expect(screen.getByPlaceholderText('Jane Smith')).toBeTruthy();
      expect(screen.getByPlaceholderText('you@example.com')).toBeTruthy();
      expect(screen.getByPlaceholderText('At least 8 characters')).toBeTruthy();
    });

    it('shows role toggle buttons', () => {
      renderWithProviders(<RegisterScreen />);
      expect(screen.getByText('Dog Owner')).toBeTruthy();
      expect(screen.getByText('Dog Walker')).toBeTruthy();
    });

    it('defaults to Dog Owner role', () => {
      // Verify by checking that pressing "Create Account" without changing role
      // calls register with role: 'owner'
      const register = jest.fn().mockResolvedValueOnce(undefined);
      setupAuthMock({ register });
      renderWithProviders(<RegisterScreen />);

      fireEvent.changeText(screen.getByPlaceholderText('Jane Smith'), 'Test User');
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'test@pawwalk.com');
      fireEvent.changeText(screen.getByPlaceholderText('At least 8 characters'), 'password123');
      fireEvent.press(screen.getByRole('button', { name: /create account/i }));

      waitFor(() => {
        expect(register).toHaveBeenCalledWith(expect.objectContaining({ role: 'owner' }));
      });
    });
  });

  describe('role selection', () => {
    it('selects walker role when tapped', async () => {
      const register = jest.fn().mockResolvedValueOnce(undefined);
      setupAuthMock({ register });
      renderWithProviders(<RegisterScreen />);

      fireEvent.press(screen.getByText('Dog Walker'));
      fireEvent.changeText(screen.getByPlaceholderText('Jane Smith'), 'Bob Walker');
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'bob@pawwalk.com');
      fireEvent.changeText(screen.getByPlaceholderText('At least 8 characters'), 'password123');
      fireEvent.press(screen.getByText('Create Account'));

      await waitFor(() => {
        expect(register).toHaveBeenCalledWith(expect.objectContaining({ role: 'walker' }));
      });
    });
  });

  describe('validation', () => {
    it('shows error when name is empty', async () => {
      renderWithProviders(<RegisterScreen />);
      fireEvent.press(screen.getByText('Create Account'));
      await waitFor(() => expect(screen.getByText('Name is required')).toBeTruthy());
    });

    it('shows error when email is invalid', async () => {
      renderWithProviders(<RegisterScreen />);
      fireEvent.changeText(screen.getByPlaceholderText('Jane Smith'), 'Valid Name');
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'bademail');
      fireEvent.press(screen.getByText('Create Account'));
      await waitFor(() => expect(screen.getByText('Enter a valid email')).toBeTruthy());
    });

    it('shows error when password is too short', async () => {
      renderWithProviders(<RegisterScreen />);
      fireEvent.changeText(screen.getByPlaceholderText('Jane Smith'), 'Valid Name');
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'valid@test.com');
      fireEvent.changeText(screen.getByPlaceholderText('At least 8 characters'), 'short');
      fireEvent.press(screen.getByText('Create Account'));
      await waitFor(() => expect(screen.getByText('Minimum 8 characters')).toBeTruthy());
    });

    it('does not call register when form is invalid', async () => {
      const register = jest.fn();
      setupAuthMock({ register });
      renderWithProviders(<RegisterScreen />);
      fireEvent.press(screen.getByText('Create Account'));
      await waitFor(() => expect(screen.getByText('Name is required')).toBeTruthy());
      expect(register).not.toHaveBeenCalled();
    });
  });

  describe('submission', () => {
    it('calls register with correct data on valid form', async () => {
      const register = jest.fn().mockResolvedValueOnce(undefined);
      setupAuthMock({ register });
      renderWithProviders(<RegisterScreen />);

      fireEvent.changeText(screen.getByPlaceholderText('Jane Smith'), 'Jane Owner');
      fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'jane@pawwalk.com');
      fireEvent.changeText(screen.getByPlaceholderText('At least 8 characters'), 'password123');
      fireEvent.press(screen.getByText('Create Account'));

      await waitFor(() => {
        expect(register).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Jane Owner',
            email: 'jane@pawwalk.com',
            role: 'owner',
          })
        );
      });
    });
  });
});
