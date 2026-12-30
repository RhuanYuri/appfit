import { Eye, EyeOff } from 'lucide-react';
import React, { forwardRef, useState } from 'react';

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  className?: string;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput({ className = '', ...props }, ref) {
    const [visible, setVisible] = useState(false);

    return (
      <div className="relative">
        <input
          ref={ref}
          {...props}
          type={visible ? 'text' : 'password'}
          className={`min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] pr-12 pl-3.5 ${className}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          className="absolute top-1/2 right-1.5 inline-flex min-h-10 min-w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--pf-text-muted)] hover:bg-[var(--pf-surface-alt)]"
        >
          {visible ? (
            <EyeOff className="h-4.5 w-4.5" aria-hidden="true" />
          ) : (
            <Eye className="h-4.5 w-4.5" aria-hidden="true" />
          )}
        </button>
      </div>
    );
  },
);
