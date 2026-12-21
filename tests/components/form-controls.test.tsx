import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormField } from '@/components/ui/FormField';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { TextInput } from '@/components/ui/TextInput';

const HEX_COLOUR = /#[0-9a-f]{3,8}\b/i;
const ARBITRARY_VALUE = /\[[^\]]+\]/;

describe('FormField', () => {
  it('associates a visible label, hint, error, and control through stable ids', () => {
    const { container } = render(
      <FormField
        id="fullName"
        label="Full Name"
        hint="As it appears on your delivery."
        error="Enter your full name."
        required
      >
        {(field) => <TextInput {...field} name="fullName" />}
      </FormField>,
    );

    const input = screen.getByRole('textbox', { name: /Full Name/ });
    expect(input).toHaveAttribute('id', 'fullName');
    expect(input).toHaveAttribute('name', 'fullName');
    expect(input).toBeRequired();
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'fullName-hint fullName-error');

    const label = container.querySelector('label');
    expect(label).toHaveAttribute('for', 'fullName');
    expect(label).toHaveTextContent('Full Name');
    expect(label).toHaveTextContent('(required)');

    const hint = container.querySelector('#fullName-hint');
    expect(hint).not.toBeNull();
    expect(hint).toHaveTextContent('As it appears on your delivery.');

    const error = container.querySelector('#fullName-error');
    expect(error).not.toBeNull();
    expect(error).toHaveTextContent('Enter your full name.');
    expect(error?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(error?.className).toContain('text-danger');

    // Hint appears before the control and the error after it.
    const hintPosition = hint!.compareDocumentPosition(input);
    const errorPosition = error!.compareDocumentPosition(input);
    expect(hintPosition & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(errorPosition & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it('omits describedby when there is no hint or error and marks optional fields plainly', () => {
    const { container, rerender } = render(
      <FormField id="email" label="Email">
        {(field) => <TextInput {...field} type="email" name="email" />}
      </FormField>,
    );
    let input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toBeRequired();
    expect(container.querySelector('label')).not.toHaveTextContent('(required)');
    expect(container.querySelector('#email-error')).toBeNull();
    expect(container.querySelector('#email-hint')).toBeNull();

    rerender(
      <FormField id="email" label="Email" error="Enter a valid email address.">
        {(field) => <TextInput {...field} type="email" name="email" />}
      </FormField>,
    );
    input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAttribute('aria-describedby', 'email-error');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(container.querySelector('#email-error')).toHaveTextContent(
      'Enter a valid email address.',
    );
  });

  it('renders textarea and select controls through the same field wiring', () => {
    render(
      <>
        <FormField
          id="deliveryAddress"
          label="Delivery Address"
          hint="Include your street, city, and postal code."
          error="Enter your delivery address."
          required
        >
          {(field) => <Textarea {...field} name="deliveryAddress" />}
        </FormField>
        <FormField id="sort" label="Sort by">
          {(field) => (
            <Select {...field} name="sort" defaultValue="recommended">
              <option value="recommended">Recommended</option>
              <option value="price-asc">Price: Low to High</option>
            </Select>
          )}
        </FormField>
      </>,
    );

    const textarea = screen.getByRole('textbox', { name: /Delivery Address/ });
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute(
      'aria-describedby',
      'deliveryAddress-hint deliveryAddress-error',
    );
    expect(textarea).toHaveAttribute('aria-invalid', 'true');

    const select = screen.getByRole('combobox', { name: 'Sort by' });
    expect(select.tagName).toBe('SELECT');
    expect(select).not.toHaveAttribute('aria-describedby');
    expect(screen.getByRole('option', { name: 'Recommended' })).toBeInTheDocument();
  });
});

describe('native form controls styling', () => {
  it('styles TextInput with tokens, 16px base text, 44px target, and disabled/error states', () => {
    const { rerender } = render(<TextInput name="q" placeholder="Search" />);
    let input = screen.getByRole('textbox');
    expect(input.className).toContain('text-base');
    expect(input.className).toContain('min-h-11');
    expect(input.className).toContain('touch-target');
    expect(input.className).toContain('border-border-strong');
    expect(input.className).toContain('bg-surface');
    expect(input.className).toContain('rounded-sm');
    expect(input.className).toContain('focus-visible:outline-focus');
    expect(input.className).toContain('aria-invalid:border-danger');
    expect(input.className).toContain('disabled:bg-surface-muted');
    expect(input.className).not.toMatch(HEX_COLOUR);
    expect(input.className).not.toMatch(ARBITRARY_VALUE);

    rerender(<TextInput name="q" disabled aria-invalid="true" defaultValue="x" />);
    input = screen.getByRole('textbox');
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.className).toContain('disabled:cursor-not-allowed');
  });

  it('styles Textarea with a 96px minimum and vertical resize', () => {
    render(<Textarea name="deliveryAddress" rows={4} />);
    const textarea = screen.getByRole('textbox');
    expect(textarea.className).toContain('min-h-24');
    expect(textarea.className).toContain('resize-y');
    expect(textarea.className).toContain('text-base');
    expect(textarea.className).toContain('border-border-strong');
    expect(textarea.className).toContain('aria-invalid:border-danger');
    expect(textarea.className).not.toMatch(HEX_COLOUR);
    expect(textarea.className).not.toMatch(ARBITRARY_VALUE);
  });

  it('styles Select with appearance-none, right padding, and a decorative chevron', () => {
    const { container } = render(
      <Select name="sort" defaultValue="recommended" aria-label="Sort by">
        <option value="recommended">Recommended</option>
      </Select>,
    );
    const select = screen.getByRole('combobox', { name: 'Sort by' });
    expect(select.className).toContain('appearance-none');
    expect(select.className).toContain('pr-xl');
    expect(select.className).toContain('text-base');
    expect(select.className).toContain('min-h-11');
    expect(select.className).toContain('border-border-strong');
    expect(select.className).not.toMatch(HEX_COLOUR);
    expect(select.className).not.toMatch(ARBITRARY_VALUE);

    const wrapper = select.parentElement;
    expect(wrapper?.className).toContain('relative');
    const chevron = container.querySelector('svg');
    expect(chevron).not.toBeNull();
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
    expect(chevron).toHaveAttribute('focusable', 'false');
  });
});
