'use client';

import { startTransition, useActionState, useState, type FormEvent } from 'react';
import { placeOrder } from '@/features/checkout/actions';
import type { OrderFormValues, PlaceOrderResult } from '@/features/checkout/place-order';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { FormField } from '@/components/ui/FormField';
import { Textarea } from '@/components/ui/Textarea';
import { TextInput } from '@/components/ui/TextInput';

export interface CheckoutFormProps {
  checkoutToken: string;
}

const INITIAL_VALUES: OrderFormValues = {
  fullName: '',
  email: '',
  phone: '',
  deliveryAddress: '',
};

export function CheckoutForm({ checkoutToken }: CheckoutFormProps) {
  const [values, setValues] = useState<OrderFormValues>(INITIAL_VALUES);
  const [state, submitAction, isPending] = useActionState<PlaceOrderResult | null, FormData>(
    async (_previous, formData) =>
      placeOrder({
        fullName: String(formData.get('fullName') ?? ''),
        email: String(formData.get('email') ?? ''),
        phone: String(formData.get('phone') ?? ''),
        deliveryAddress: String(formData.get('deliveryAddress') ?? ''),
        checkoutToken,
      }),
    null,
  );

  const fieldErrors = state?.status === 'error' ? state.fieldErrors : undefined;

  function updateField(field: keyof OrderFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    const formData = new FormData();
    formData.set('fullName', values.fullName);
    formData.set('email', values.email);
    formData.set('phone', values.phone);
    formData.set('deliveryAddress', values.deliveryAddress);
    startTransition(() => submitAction(formData));
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={isPending ? true : undefined}
      className="gap-lg flex flex-col"
      noValidate
    >
      {state?.status === 'error' ? (
        <Alert
          tone="error"
          action={
            state.fieldErrors?.checkoutToken ? (
              <ButtonLink href="/cart" variant="secondary" size="md">
                Back to Cart
              </ButtonLink>
            ) : undefined
          }
        >
          <p>{state.message}</p>
        </Alert>
      ) : null}

      <FormField id="fullName" label="Full name" required error={fieldErrors?.fullName}>
        {(fieldProps) => (
          <TextInput
            {...fieldProps}
            name="fullName"
            autoComplete="name"
            value={values.fullName}
            onChange={(event) => updateField('fullName', event.target.value)}
          />
        )}
      </FormField>

      <div className="gap-md grid grid-cols-1 sm:grid-cols-2">
        <FormField id="email" label="Email address" required error={fieldErrors?.email}>
          {(fieldProps) => (
            <TextInput
              {...fieldProps}
              name="email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(event) => updateField('email', event.target.value)}
            />
          )}
        </FormField>

        <FormField id="phone" label="Phone number" required error={fieldErrors?.phone}>
          {(fieldProps) => (
            <TextInput
              {...fieldProps}
              name="phone"
              type="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={(event) => updateField('phone', event.target.value)}
            />
          )}
        </FormField>
      </div>

      <FormField
        id="deliveryAddress"
        label="Delivery address"
        required
        error={fieldErrors?.deliveryAddress}
      >
        {(fieldProps) => (
          <Textarea
            {...fieldProps}
            name="deliveryAddress"
            autoComplete="street-address"
            rows={4}
            value={values.deliveryAddress}
            onChange={(event) => updateField('deliveryAddress', event.target.value)}
          />
        )}
      </FormField>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={isPending}
        loadingText="Placing order…"
        className="w-full tracking-label uppercase"
      >
        Place Order
      </Button>
    </form>
  );
}
