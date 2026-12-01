import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white px-6 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">404</p>
      <h1 className="text-2xl font-semibold text-[#051A24]">Page not found</h1>
      <p className="max-w-md text-sm text-neutral-600">
        The page you are looking for does not exist or has moved.
      </p>
      <Link
        href="/"
        className="rounded-full bg-[#051A24] px-5 py-2.5 text-sm font-medium text-white no-underline"
      >
        Back to Discover
      </Link>
    </div>
  );
}
