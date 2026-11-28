"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getUserProfile, signIn } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase";
import { DiscoverSvgSprite } from "@/components/discover/DiscoverIcons";

export default function LoginPage() {
  const [isLight, setIsLight] = useState(true);
  const [loginAs, setLoginAs] = useState<"customer" | "provider">("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    try {
      if (localStorage.getItem("discover-light") === "false") {
        setIsLight(false);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!isSupabaseConfigured) {
      router.push(loginAs === "provider" ? "/staff/dashboard" : "/book");
      return;
    }

    const { data, error: signInErr } = await signIn(email, password);

    if (signInErr) {
      setError(signInErr.message);
      setLoading(false);
      return;
    }

    if (data.user) {
      const { data: profile } = await getUserProfile(data.user.id);
      const role = profile?.role || data.user.user_metadata?.role;
      if (role === "admin") {
        router.push("/admin/dashboard");
      } else if (role === "staff" || loginAs === "provider") {
        router.push("/staff/dashboard");
      } else {
        router.push("/book");
      }
    } else {
      router.push(loginAs === "provider" ? "/staff/dashboard" : "/book");
    }
  };

  return (
    <div
      className={`discover-shell ${
        isLight ? "light" : ""
      } min-h-screen flex flex-col justify-between px-4 py-6 sm:px-8`}
    >
      <DiscoverSvgSprite />

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[var(--fonts-100)] no-underline"
        >
          <svg className="h-8 w-8">
            <use href="#discover-logo" />
          </svg>
          <span className="text-lg font-medium tracking-[-0.03em]">
            Discover
          </span>
        </Link>

        <Link
          href="/auth/signup"
          className="rounded-full border border-[var(--fonts-20)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--accent)]"
        >
          Create account
        </Link>
      </header>

      <main className="mx-auto my-8 w-full max-w-md rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-9 shadow-xl">
        <div className="mb-6 text-center">
          <h1 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
            Welcome <span className="it text-[1.08em]">back.</span>
          </h1>
          <p className="mt-1.5 text-sm text-[var(--fonts-64)]">
            Sign in as a customer or service provider
          </p>
        </div>

        {/* Role Toggle */}
        <div className="mb-6 grid grid-cols-2 gap-2 rounded-full bg-[var(--card-surface)] p-1.5 border border-[var(--lines)]">
          <button
            type="button"
            onClick={() => setLoginAs("customer")}
            className={`rounded-full py-2 text-xs font-medium border-0 cursor-pointer transition-all ${
              loginAs === "customer"
                ? "bg-[var(--btn-bg)] text-[var(--btn-ink)] font-semibold"
                : "bg-transparent text-[var(--fonts-64)]"
            }`}
          >
            Customer
          </button>
          <button
            type="button"
            onClick={() => setLoginAs("provider")}
            className={`rounded-full py-2 text-xs font-medium border-0 cursor-pointer transition-all ${
              loginAs === "provider"
                ? "bg-[var(--btn-bg)] text-[var(--btn-ink)] font-semibold"
                : "bg-transparent text-[var(--fonts-64)]"
            }`}
          >
            Barber / Spa Provider
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--fonts-64)]">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="w-full rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-4 py-3 text-sm text-[var(--fonts-100)] placeholder:text-[var(--fonts-50)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--fonts-64)]">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-4 py-3 text-sm text-[var(--fonts-100)] placeholder:text-[var(--fonts-50)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 h-12 w-full rounded-full bg-[var(--btn-bg)] text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer transition-colors hover:bg-[var(--accent)] disabled:opacity-50"
          >
            {loading
              ? "Signing in…"
              : loginAs === "provider"
              ? "Open Provider Dashboard →"
              : "Continue to Booking →"}
          </button>
        </form>
      </main>

      <footer className="text-center text-xs text-[var(--fonts-64)]">
        New here?{" "}
        <Link
          href="/auth/signup"
          className="font-medium text-[var(--fonts-100)] underline underline-offset-4"
        >
          Create a Customer or Provider account
        </Link>
      </footer>
    </div>
  );
}
