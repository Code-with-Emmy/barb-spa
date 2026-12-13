'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { AdminOperationsBundle } from '@/lib/services/admin-service';
import { formatNairaFromKobo } from '@/lib/format/currency';

type AdminTab = 'analytics' | 'verifications' | 'users' | 'disputes' | 'finance';

export function AdminOperationsConsole({
  initialBundle,
}: {
  initialBundle: AdminOperationsBundle;
}) {
  const [bundle, setBundle] = useState(initialBundle);
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [userSearch, setUserSearch] = useState('');
  const [commissionBps, setCommissionBps] = useState(
    String(initialBundle.metrics.activeCommissionBps),
  );
  const [commissionReason, setCommissionReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch('/api/admin/overview', { cache: 'no-store' });
    if (res.ok) {
      setBundle(await res.json());
    }
  }

  async function callAdminApi(url: string, body: unknown, successText: string) {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Admin operation failed.');
      await refresh();
      setStatusMsg(successText);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Admin operation failed.');
    } finally {
      setBusy(false);
    }
  }

  const filteredUsers = bundle.users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      (u.full_name ?? '').toLowerCase().includes(q) ||
      (u.email ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="discover-shell light min-h-screen bg-[var(--mainbg)] text-[var(--fonts-100)]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--lines)] pb-5">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[var(--fonts-64)]">
              Barb Spa Operations
            </p>
            <h1 className="mt-1 text-2xl font-medium sm:text-3xl">
              Admin Operations &amp; Audit Console
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/dashboard"
              className="rounded-full border border-[var(--lines)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline"
            >
              Admin Home
            </Link>
            <Link
              href="/admin/dashboard/settings"
              className="rounded-full border border-[var(--lines)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline"
            >
              Settings
            </Link>
          </div>
        </div>

        {/* Mobile-scrollable tabs */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          {(
            [
              ['analytics', 'Analytics & Audit'],
              ['verifications', `Verifications (${bundle.metrics.pendingReviews})`],
              ['users', `Users (${bundle.users.length})`],
              ['disputes', `Disputes (${bundle.metrics.openDisputes})`],
              ['finance', 'Finance & Commissions'],
            ] as [AdminTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium border cursor-pointer ${
                tab === id
                  ? 'border-transparent bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                  : 'border-[var(--lines)] bg-[var(--secondbg)] text-[var(--fonts-64)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div role="alert" className="mb-5 rounded-2xl border border-red-400/50 bg-red-500/10 p-4 text-sm text-red-900">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div role="status" className="mb-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-950">
            {statusMsg}
          </div>
        )}

        {tab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-4">
                <p className="text-xs text-[var(--fonts-64)]">Providers</p>
                <p className="mt-1 text-2xl font-semibold">{bundle.metrics.totalProviders}</p>
              </div>
              <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-4">
                <p className="text-xs text-[var(--fonts-64)]">Confirmed Bookings</p>
                <p className="mt-1 text-2xl font-semibold">{bundle.metrics.confirmedBookings}</p>
              </div>
              <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-4">
                <p className="text-xs text-[var(--fonts-64)]">Gross NGN Volume</p>
                <p className="mt-1 text-2xl font-semibold">
                  {formatNairaFromKobo(bundle.metrics.grossVolumeKobo)}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-4">
                <p className="text-xs text-[var(--fonts-64)]">Platform Commission</p>
                <p className="mt-1 text-2xl font-semibold">
                  {formatNairaFromKobo(bundle.metrics.commissionEarnedKobo)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5">
              <h2 className="text-lg font-medium">Immutable Admin Activity Log</h2>
              {bundle.auditLogs.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--fonts-64)]">No audit entries recorded yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-[var(--lines)] text-xs">
                  {bundle.auditLogs.map((log) => (
                    <li key={log.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                      <span className="font-medium">{log.action}</span>
                      <span className="text-[var(--fonts-64)]">
                        {log.entity_type} · {new Date(log.created_at).toLocaleString('en-NG')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {tab === 'verifications' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5">
              <h2 className="text-lg font-medium">Verification Documents</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {bundle.verifications.map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--secondbg)] p-3.5">
                    <div>
                      <p className="font-medium">{v.document_type ?? v.verification_type}</p>
                      <p className="text-xs text-[var(--fonts-64)]">Status: {v.status}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          callAdminApi(
                            `/api/admin/verifications/${v.id}/review`,
                            { decision: 'approved' },
                            'Verification approved.',
                          )
                        }
                        className="rounded-full bg-[var(--btn-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                      >
                        Approve Doc
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          callAdminApi(
                            `/api/admin/verifications/${v.id}/review`,
                            { decision: 'rejected', reason: 'Unreadable document' },
                            'Verification rejected.',
                          )
                        }
                        className="rounded-full border border-[var(--lines)] px-3.5 py-1.5 text-xs cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5">
              <h2 className="text-lg font-medium">Provider Approval Queue</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {bundle.providers.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--secondbg)] p-3.5">
                    <div>
                      <p className="font-medium">{p.display_name}</p>
                      <p className="text-xs text-[var(--fonts-64)]">
                        {p.status} · verification: {p.verification_status}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          callAdminApi(
                            `/api/admin/providers/${p.id}/review`,
                            { decision: 'approved', reason: 'All checks passed' },
                            'Provider approved and published.',
                          )
                        }
                        className="rounded-full bg-[var(--btn-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                      >
                        Approve &amp; Publish
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          callAdminApi(
                            `/api/admin/providers/${p.id}/review`,
                            { decision: 'suspended', reason: 'Policy review' },
                            'Provider suspended.',
                          )
                        }
                        className="rounded-full border border-red-400/50 px-3.5 py-1.5 text-xs text-red-700 cursor-pointer"
                      >
                        Suspend
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-medium">User Directory &amp; Safety</h2>
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name or email..."
                className="rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2 text-xs"
              />
            </div>
            <ul className="divide-y divide-[var(--lines)] text-sm">
              {filteredUsers.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium">{u.full_name ?? u.email ?? u.id}</p>
                    <p className="text-xs text-[var(--fonts-64)]">
                      {u.email} · {u.role} · {u.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      callAdminApi(
                        `/api/admin/users/${u.id}/status`,
                        {
                          status: u.status === 'active' ? 'suspended' : 'active',
                          reason:
                            u.status === 'active'
                              ? 'Suspended by administrator review'
                              : 'Reactivated by administrator',
                        },
                        `Account updated.`,
                      )
                    }
                    className="rounded-full border border-[var(--lines)] px-3.5 py-1.5 text-xs cursor-pointer"
                  >
                    {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === 'disputes' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5">
              <h2 className="text-lg font-medium">Dispute Queue</h2>
              {bundle.disputes.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--fonts-64)]">No disputes reported.</p>
              ) : (
                <ul className="mt-4 space-y-3 text-sm">
                  {bundle.disputes.map((d) => (
                    <li key={d.id} className="rounded-xl bg-[var(--secondbg)] p-4">
                      <p className="font-medium">
                        {d.reason_category} — {d.status}
                      </p>
                      <p className="mt-1 text-xs text-[var(--fonts-64)]">{d.description}</p>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            callAdminApi(
                              `/api/admin/disputes/${d.id}/resolve`,
                              {
                                status: 'resolved_customer_refund',
                                resolutionNotes: 'Resolved in favour of customer',
                              },
                              'Dispute resolved (customer refund).',
                            )
                          }
                          className="rounded-full bg-[var(--btn-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                        >
                          Resolve Refund
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            callAdminApi(
                              `/api/admin/disputes/${d.id}/resolve`,
                              {
                                status: 'resolved_provider_favour',
                                resolutionNotes: 'Resolved in favour of provider',
                              },
                              'Dispute resolved (provider favour).',
                            )
                          }
                          className="rounded-full border border-[var(--lines)] px-3.5 py-1.5 text-xs cursor-pointer"
                        >
                          Provider Favour
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5">
              <h2 className="text-lg font-medium">Pending Portfolio Moderation</h2>
              {bundle.pendingPortfolio.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--fonts-64)]">All portfolio uploads reviewed.</p>
              ) : (
                <ul className="mt-4 space-y-2.5 text-sm">
                  {bundle.pendingPortfolio.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--secondbg)] p-3">
                      <span className="truncate text-xs">{m.caption || m.public_url}</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            callAdminApi(
                              `/api/admin/portfolio/${m.id}/moderate`,
                              { status: 'approved' },
                              'Portfolio image approved.',
                            )
                          }
                          className="rounded-full bg-[var(--btn-bg)] px-3 py-1 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            callAdminApi(
                              `/api/admin/portfolio/${m.id}/moderate`,
                              { status: 'rejected', reason: 'Off-guidelines image' },
                              'Portfolio image rejected.',
                            )
                          }
                          className="rounded-full border border-[var(--lines)] px-3 py-1 text-xs cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {tab === 'finance' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              callAdminApi(
                '/api/admin/commissions',
                {
                  name: 'Updated Marketplace Commission',
                  commissionBps: Number(commissionBps),
                  fixedFeeNgn: 0,
                  reason: commissionReason,
                },
                'Commission rule updated and audited.',
              );
            }}
            className="max-w-lg space-y-4 rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-6"
          >
            <h2 className="text-lg font-medium">Platform Commission Rule</h2>
            <p className="text-xs text-[var(--fonts-64)]">
              Current active rate: {(bundle.metrics.activeCommissionBps / 100).toFixed(2)}% ({bundle.metrics.activeCommissionBps} bps).
            </p>
            <label className="block text-xs font-medium">
              Commission Basis Points (1000 = 10%)
              <input
                type="number"
                min={0}
                max={5000}
                value={commissionBps}
                onChange={(e) => setCommissionBps(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-medium">
              Audit Reason
              <input
                type="text"
                required
                value={commissionReason}
                onChange={(e) => setCommissionReason(e.target.value)}
                placeholder="Lagos pilot commission update"
                className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="rounded-full bg-[var(--btn-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
            >
              Update Commission Rule
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
