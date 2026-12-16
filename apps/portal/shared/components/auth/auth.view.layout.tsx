import type { ReactNode } from 'react';

interface AuthViewLayoutProps {
  children: ReactNode;
  description: string;
  title: string;
}

export const AuthViewLayout = ({ children, description, title }: AuthViewLayoutProps) => {
  return (
    <section className="bg-surface flex min-h-screen items-center justify-center px-6">
      <div className="border-border bg-surface-container w-full max-w-xl border p-8 md:p-10">
        <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">{title}</h1>
        <p className="text-status-muted mt-3 text-base">{description}</p>

        {children}
      </div>
    </section>
  );
};
