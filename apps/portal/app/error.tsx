'use client';

import Link from 'next/link';
import { ROUTES } from '@/shared/routes/constants/routes.constants';

interface IProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

/** Sits outside the locale segment, so the copy is fixed English. Never shows the exception message. */
const ErrorPage = ({ error, reset }: IProps) => (
  <div className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center gap-4 px-4">
    <h1 className="text-center text-2xl font-semibold">This page could not be opened</h1>
    <p className="text-muted-foreground max-w-prose text-center text-sm">
      Something on our side stopped working. Your writing is safe. Try again, and if it keeps happening, tell us the
      reference below.
    </p>
    <div className="flex items-center gap-2">
      <button
        className="bg-primary text-primary-foreground hover:bg-primary/90 min-h-11 px-4 py-2 text-sm"
        onClick={reset}
        type="button"
      >
        Try again
      </button>
      <Link
        className="border-border text-foreground hover:bg-muted min-h-11 border px-4 py-2 text-sm"
        href={ROUTES.PORTAL}
      >
        Go to the start
      </Link>
    </div>
    {error.digest === undefined ? null : (
      <p className="text-muted-foreground/70 text-xs">{`Reference: ${error.digest}`}</p>
    )}
  </div>
);

export default ErrorPage;
