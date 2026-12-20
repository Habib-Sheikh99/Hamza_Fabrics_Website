"use client";

import Link from "next/link";
import { useActionState } from "react";
import { TextField } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import type { ActionResult } from "@/lib/errors";
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  resetPasswordAction,
  updateProfileAction,
} from "../actions";

type State = ActionResult | null;

export function FormAlert({ state }: { state: State }) {
  if (!state?.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={
        state.ok
          ? "rounded-sm border border-success/40 bg-success/10 px-4 py-3 text-sm text-success"
          : "rounded-sm border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
      }
    >
      {state.message}
    </p>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState<State, FormData>(loginAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormAlert state={state} />
      <TextField id="email" label="Email" type="email" autoComplete="email" required error={errors.email} />
      <TextField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        error={errors.password}
      />
      <div className="flex items-center justify-between text-sm">
        <Link href="/forgot-password" className="text-accent-dark underline-offset-4 hover:underline">
          Forgot your password?
        </Link>
      </div>
      <SubmitButton className="w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action] = useActionState<State, FormData>(registerAction, null);
  const errors = state?.fieldErrors ?? {};

  if (state?.ok) return <FormAlert state={state} />;

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormAlert state={state} />
      <TextField id="fullName" label="Full name" autoComplete="name" required error={errors.fullName} />
      <TextField id="email" label="Email" type="email" autoComplete="email" required error={errors.email} />
      <TextField
        id="phone"
        label="Phone number"
        type="tel"
        autoComplete="tel"
        required
        placeholder="03XX XXXXXXX"
        error={errors.phone}
      />
      <TextField
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 8 characters, with a letter and a number."
        error={errors.password}
      />
      <TextField
        id="confirmPassword"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        required
        error={errors.confirmPassword}
      />
      <SubmitButton className="w-full" pendingLabel="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState<State, FormData>(forgotPasswordAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <TextField id="email" label="Email" type="email" autoComplete="email" required error={errors.email} />
      <SubmitButton className="w-full" pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState<State, FormData>(resetPasswordAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <TextField
        id="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 8 characters, with a letter and a number."
        error={errors.password}
      />
      <TextField
        id="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
        error={errors.confirmPassword}
      />
      <SubmitButton className="w-full" pendingLabel="Saving…">
        Update password
      </SubmitButton>
    </form>
  );
}

export function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string; email: string }) {
  const [state, action] = useActionState<State, FormData>(updateProfileAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />
      <TextField id="email" label="Email" value={email} readOnly disabled hint="Contact us to change your email." />
      <TextField
        id="fullName"
        label="Full name"
        defaultValue={fullName}
        autoComplete="name"
        required
        error={errors.fullName}
      />
      <TextField
        id="phone"
        label="Phone number"
        type="tel"
        defaultValue={phone}
        autoComplete="tel"
        required
        error={errors.phone}
      />
      <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
    </form>
  );
}
