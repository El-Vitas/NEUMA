import { notFound } from 'next/navigation';

/** Without a route that matches, Next answers outside `[locale]`, with the page that has no language. */
export default function UnmatchedPage(): never {
  notFound();
}
