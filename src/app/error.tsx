'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { captureException } from '@/lib/monitoring';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureException(error, { boundary: 'app', digest: error.digest });
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white px-6 text-center">
      <h1 className="text-2xl font-semibold text-[#051A24]">
        Something went wrong.
      </h1>
      <p className="max-w-md text-sm text-neutral-600">
        The page could not be loaded. Try again, or return to the home page.
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-[#051A24] px-5 py-2.5 text-sm font-medium text-white"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-medium text-[#051A24] no-underline"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
