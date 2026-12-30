import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, registerSchema } from '@pulsofit/shared';
import { Activity } from 'lucide-react';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import type { z } from 'zod';
import { PasswordInput } from '../components/PasswordInput.js';
import { useAuth } from '../context/AuthContext.js';
import { apiFetch } from '../lib/api.js';

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

export function LoginPage() {
  const { loginWithTokens } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(data: LoginForm) {
    setServerError(null);
    try {
      const res = await apiFetch<{ accessToken: string; refreshToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      await loginWithTokens(res.accessToken, res.refreshToken);
      navigate('/');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Erro ao entrar');
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--pf-bg)] p-4">
      <div className="w-full max-w-md rounded-3xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--pf-primary)] text-white">
            <Activity className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Entrar no PulsoFit</h1>
            <p className="text-sm text-[var(--pf-text-muted)]">Organize seus treinos no seu ritmo.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError && (
            <div role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-[var(--pf-danger)]">
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="mb-1 block text-sm font-medium">
              E-mail
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-err' : undefined}
              {...register('email')}
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
            {errors.email && (
              <p id="login-email-err" className="mt-1 text-xs text-[var(--pf-danger)]">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="login-pwd" className="mb-1 block text-sm font-medium">
              Senha
            </label>
            <PasswordInput
              id="login-pwd"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              {...register('password')}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-[var(--pf-danger)]">{errors.password.message}</p>
            )}
          </div>

          <div className="text-right">
            <Link to="/forgot-password" className="text-sm font-medium text-[var(--pf-primary)] hover:underline">
              Esqueci minha senha
            </Link>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-12 w-full rounded-xl bg-[var(--pf-primary)] font-semibold text-white hover:bg-[var(--pf-primary-dark)] disabled:opacity-60"
          >
            {isSubmitting ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--pf-text-muted)]">
          Ainda não tem conta?{' '}
          <Link to="/register" className="font-semibold text-[var(--pf-primary)] hover:underline">
            Criar conta gratuita
          </Link>
        </p>
      </div>
    </main>
  );
}

export function RegisterPage() {
  const { loginWithTokens } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showOptional, setShowOptional] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { isTeenAccount: false },
  });

  async function onSubmit(data: RegisterForm) {
    setServerError(null);
    try {
      const res = await apiFetch<{ accessToken: string; refreshToken: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      await loginWithTokens(res.accessToken, res.refreshToken);
      navigate('/');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Erro ao cadastrar');
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--pf-bg)] p-4">
      <div className="w-full max-w-lg rounded-3xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-8 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">Criar conta no PulsoFit</h1>
        <p className="mt-1 text-sm text-[var(--pf-text-muted)]">
          Cadastro rápido em menos de um minuto. Dados complementares são opcionais.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          {serverError && (
            <div role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-[var(--pf-danger)]">
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="reg-name" className="mb-1 block text-sm font-medium">
              Nome completo *
            </label>
            <input
              id="reg-name"
              autoComplete="name"
              {...register('fullName')}
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-[var(--pf-danger)]">{errors.fullName.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-email" className="mb-1 block text-sm font-medium">
                E-mail *
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                {...register('email')}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[var(--pf-danger)]">{errors.email.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="reg-phone" className="mb-1 block text-sm font-medium">
                Telefone *
              </label>
              <input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                placeholder="(98) 99999-0000"
                {...register('phone')}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-[var(--pf-danger)]">{errors.phone.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="reg-pwd" className="mb-1 block text-sm font-medium">
              Senha * <span className="text-xs text-[var(--pf-text-muted)]">(mínimo 8 caracteres)</span>
            </label>
            <PasswordInput
              id="reg-pwd"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              {...register('password')}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-[var(--pf-danger)]">{errors.password.message}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowOptional((v) => !v)}
            aria-expanded={showOptional}
            className="text-sm font-medium text-[var(--pf-primary)] hover:underline"
          >
            {showOptional ? 'Ocultar dados opcionais' : '+ Informar altura e peso (opcional)'}
          </button>

          {showOptional && (
            <div className="grid gap-4 rounded-2xl bg-[var(--pf-surface-alt)] p-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-height" className="mb-1 block text-sm font-medium">
                  Altura (cm, opcional)
                </label>
                <input
                  id="reg-height"
                  type="number"
                  step="0.5"
                  {...register('heightCm', {
                    setValueAs: (v) => (v === '' ? null : Number(v)),
                  })}
                  className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
                />
              </div>
              <div>
                <label htmlFor="reg-weight" className="mb-1 block text-sm font-medium">
                  Peso (kg, opcional)
                </label>
                <input
                  id="reg-weight"
                  type="number"
                  step="0.1"
                  {...register('weightKg', {
                    setValueAs: (v) => (v === '' ? null : Number(v)),
                  })}
                  className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
                />
              </div>
            </div>
          )}

          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" {...register('isTeenAccount')} className="mt-1 h-4 w-4" />
            <span>
              Conta para adolescente (ativa proteções extras: sem lembretes corporais ou alertas de peso).
            </span>
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-12 w-full rounded-xl bg-[var(--pf-primary)] font-semibold text-white hover:bg-[var(--pf-primary-dark)] disabled:opacity-60"
          >
            {isSubmitting ? 'Criando conta...' : 'Começar minha jornada'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--pf-text-muted)]">
          Já possui conta?{' '}
          <Link to="/login" className="font-semibold text-[var(--pf-primary)] hover:underline">
            Fazer login
          </Link>
        </p>
      </div>
    </main>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [devToken, setDevToken] = useState<string | null>(null);
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{ message: string; devResetToken?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setStatusMsg(res.message);
    if (res.devResetToken) {
      setDevToken(res.devResetToken);
      setToken(res.devResetToken);
    }
  }

  async function submitNewPassword(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
    navigate('/login');
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--pf-bg)] p-4">
      <div className="w-full max-w-md rounded-3xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-8">
        <h1 className="text-2xl font-bold">Recuperar senha</h1>
        <form onSubmit={requestReset} className="mt-5 space-y-4">
          <div>
            <label htmlFor="forgot-email" className="mb-1 block text-sm font-medium">
              Seu e-mail cadastrado
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
          <button
            type="submit"
            className="min-h-12 w-full rounded-xl bg-[var(--pf-primary)] font-semibold text-white"
          >
            Gerar código de recuperação
          </button>
        </form>

        {statusMsg && (
          <div className="mt-4 rounded-xl bg-[var(--pf-primary-light)] p-3 text-sm text-[var(--pf-primary-dark)]">
            {statusMsg}
            {devToken && (
              <p className="mt-1 break-all text-xs">
                <strong>Ambiente Dev (token):</strong> {devToken}
              </p>
            )}
          </div>
        )}

        {statusMsg && (
          <form onSubmit={submitNewPassword} className="mt-5 space-y-3 border-t border-[var(--pf-border)] pt-5">
            <div>
              <label htmlFor="reset-token" className="mb-1 block text-sm font-medium">
                Token de recuperação
              </label>
              <input
                id="reset-token"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
              />
            </div>
            <div>
              <label htmlFor="reset-pwd" className="mb-1 block text-sm font-medium">
                Nova senha (mín. 8 caracteres)
              </label>
              <PasswordInput
                id="reset-pwd"
                autoComplete="new-password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="min-h-12 w-full rounded-xl bg-[var(--pf-primary-dark)] font-semibold text-white"
            >
              Redefinir senha
            </button>
          </form>
        )}

        <p className="mt-4 text-center text-sm">
          <Link to="/login" className="text-[var(--pf-primary)] hover:underline">
            Voltar ao login
          </Link>
        </p>
      </div>
    </main>
  );
}
