import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../../src/components/common/Button.jsx';
import { Card } from '../../src/components/common/Card.jsx';
import { Input } from '../../src/components/common/Input.jsx';
import { LoginPage } from '../../src/pages/Login/LoginPage.jsx';
import { GuestModePage } from '../../src/pages/Login/GuestModePage.jsx';
import { useAuth } from '../../src/hooks/useAuth.js';

// Mock useAuth hook to control states during rendering tests
vi.mock('../../src/hooks/useAuth.js', () => ({
  useAuth: vi.fn(),
}));

// Mock useChrome hook to prevent async lifecycle warnings in tests
vi.mock('../../src/hooks/useChrome.js', () => ({
  useChrome: () => ({
    openTab: vi.fn(),
    currentTab: null,
    sendMessage: vi.fn(),
    isLoading: false,
  })
}));

describe('UI Common Components', () => {
  it('renders Button component with children and handles clicks', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click Me</Button>);
    
    const buttonEl = screen.getByRole('button', { name: /click me/i });
    expect(buttonEl).toBeInTheDocument();
    expect(buttonEl).toHaveTextContent('Click Me');
    
    fireEvent.click(buttonEl);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('shows loader and disables button when isLoading is true', () => {
    render(<Button isLoading={true}>Submit</Button>);
    const buttonEl = screen.getByRole('button');
    expect(buttonEl).toBeDisabled();
    expect(screen.getByText('Submit')).toBeInTheDocument();
  });

  it('renders Card components with custom content and shadow classes', () => {
    const { container } = render(<Card className="my-custom-card">Card Content</Card>);
    expect(screen.getByText('Card Content')).toBeInTheDocument();
    expect(container.firstChild).toHaveClass('my-custom-card');
  });

  it('renders Input component and updates state on change', () => {
    const handleChange = vi.fn();
    render(<Input label="Username" id="user" value="" onChange={handleChange} placeholder="Enter name" />);
    
    expect(screen.getByLabelText('Username')).toBeInTheDocument();
    const inputEl = screen.getByPlaceholderText('Enter name');
    
    fireEvent.change(inputEl, { target: { value: 'Alex' } });
    expect(handleChange).toHaveBeenCalled();
  });
});

describe('Pages Rendering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders LoginPage with sign in button if no chrome profile session exists yet', () => {
    useAuth.mockReturnValue({
      login: vi.fn(),
      chromeProfile: null,
      isLoading: false,
      error: null,
    });

    render(<LoginPage />);

    expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument();
    expect(screen.getByText('Welcome to Reply Mate')).toBeInTheDocument();
  });

  it('renders LoginPage with continue as profile panel if chrome account exists', () => {
    useAuth.mockReturnValue({
      login: vi.fn(),
      chromeProfile: {
        name: 'Sarah Connor',
        email: 'sarah@resistance.org',
        picture: null,
      },
      isLoading: false,
      error: null,
    });

    render(<LoginPage />);

    expect(screen.getByText('Sarah Connor')).toBeInTheDocument();
    expect(screen.getByText('sarah@resistance.org')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue as sarah/i })).toBeInTheDocument();
  });

  it('renders GuestModePage with profile settings redirect buttons', () => {
    useAuth.mockReturnValue({
      checkChromeProfile: vi.fn(),
      isLoading: false,
    });

    render(<GuestModePage />);

    expect(screen.getByText('Sign in to Chrome Required')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open chrome profile settings/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });
});
