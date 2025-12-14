/**
 * EmptyState Component Tests
 *
 * Story 1.10: Test Infrastructure Setup
 * AC-3: Component testing with render() and assertions
 *
 * Tests for the WorldSelection EmptyState component.
 */

import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { EmptyState } from '@/components/WorldSelection/EmptyState';

describe('EmptyState', () => {
  it('renders the empty state message', () => {
    render(<EmptyState />);

    expect(screen.getByText('No worlds yet')).toBeTruthy();
    expect(screen.getByText(/Create your first world/)).toBeTruthy();
  });

  it('displays the world emoji', () => {
    render(<EmptyState />);

    expect(screen.getByText('🌍')).toBeTruthy();
  });

  it('renders complete adventure message', () => {
    render(<EmptyState />);

    expect(
      screen.getByText('Create your first world and begin your adventure!')
    ).toBeTruthy();
  });

  it('renders without crashing', () => {
    const { toJSON } = render(<EmptyState />);
    expect(toJSON()).toBeTruthy();
  });
});
