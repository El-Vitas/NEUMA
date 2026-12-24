import { describe, expect, it } from 'bun:test';
import { render, screen } from '@testing-library/react';
import { PrimaryButton } from '@/shared/components/forms/primary-button';

describe('the primary button', () => {
  it('keeps room around its label and its text size', () => {
    render(<PrimaryButton>Guardar</PrimaryButton>);

    const classes = screen.getByRole('button', { name: 'Guardar' }).className.split(' ');

    expect(classes).toContain('px-4');
    expect(classes).toContain('text-sm');
  });
});
