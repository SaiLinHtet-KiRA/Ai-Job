"use client";

/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import JobFormModal from "./_components/JobFormModal";

interface Job {
  id: number;
  title: string;
  company: string;
  location: string;
  job_type: string;
  salary_range: string;
  skills: string[];
  description: string;
  apply_url: string;
  apply_email: string;
  source: string;
  employer_id: string;
  expires_at: string | null;
  expires_in_days: number;
  created_at: string;
  applications?: string[];
}

interface Application {
  id: number;
  job_id: number;
  job_title: string;
  company: string;
  applicant_name: string;
  applicant_email: string;
  avatar_url: string | null;
  method: string;
  status: string;
  cv_url: string | null;
  cover_letter: string | null;
  salary: string;
  created_at: string;
}

const TABS = [
  { key: "jobs", label: "My Jobs" },
  { key: "applications", label: "Applications" },
  { key: "stats", label: "Stats" },
];

const statusColors: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-600",
  reviewed: "bg-blue-500/10 text-blue-600",
  accepted: "bg-emerald-500/10 text-emerald-600",
  rejected: "bg-rose-500/10 text-rose-600",
};

export default function EmployerDashboardPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("jobs");

  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | number | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editJob, setEditJob] = useState<Job | null>(null);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState<Job | null>(null);
  const [showApplicationDetail, setShowApplicationDetail] = useState<Application | null>(null);

  const [stats, setStats] = useState({ jobs: 0, apps: 0, pending: 0, reviewed: 0, accepted: 0 });

  const loadJobs = useCallback(async () => {
    try {
      const res = await fetch("/api/employer/jobs");
      const data = await res.json();
      if (res.ok) setJobs(data.jobs ?? []);
    } catch { /* ignore */ }
  }, []);

  const loadApplications = useCallback(async () => {
    try {
      const res = await fetch("/api/employer/applications");
      const data = await res.json();
      if (res.ok) setApplications(data.applications ?? []);
    } catch { /* ignore */ }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadJobs(), loadApplications()]);
    setLoading(false);
  }, [loadJobs, loadApplications]);

  useEffect(() => {
    if (sessionStatus === "loading") return;
    if (!session) { router.push("/login"); return; }
    if (session.user?.role !== "employee") { router.push("/dashboard"); return; }
    loadAll();
  }, [session, sessionStatus, router, loadAll]);

  useEffect(() => {
    setStats({
      jobs: jobs.length,
      apps: applications.length,
      pending: applications.filter((a) => a.status === "pending").length,
      reviewed: applications.filter((a) => a.status === "reviewed").length,
      accepted: applications.filter((a) => a.status === "accepted").length,
    });
  }, [jobs, applications]);

  const handleDelete = async (jobId: number) => {
    setActionLoading(jobId);
    try {
      const res = await fetch(`/api/employer/jobs/${jobId}`, { method: "DELETE" });
      if (res.ok) {
        setJobs((prev) => prev.filter((j) => j.id !== jobId));
      }
    } catch { /* ignore */ }
    setActionLoading(null);
    setShowDeleteConfirm(null);
  };

  const handleUpdateStatus = async (appId: number, newStatus: string) => {
    setActionLoading(appId);
    try {
      const res = await fetch(`/api/employer/applications/${appId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setApplications((prev) =>
          prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a))
        );
        if (showApplicationDetail?.id === appId) {
          setShowApplicationDetail((prev) => prev ? { ...prev, status: newStatus } : null);
        }
      }
    } catch { /* ignore */ }
    setActionLoading(null);
  };

  if (sessionStatus === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b1120]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-primary" />
      </main>
    );
  }

  return (
    <main className="px-6 py-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-white">Employer Dashboard</h1>
          <p className="mt-1 text-[14px] text-[#8898aa]">
            Manage your job listings and review applications.
          </p>
        </div>

        <div className="mb-6 border-b border-white/10">
          <nav className="-mb-px flex gap-6">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`relative border-b-2 px-1 pb-3 text-sm font-semibold transition-colors ${
                  activeTab === tab.key
                    ? "border-primary text-primary"
                    : "border-transparent text-[#8898aa] hover:text-white"
                }`}
              >
                {tab.label}
                {tab.key === "jobs" && (
                  <span className="ml-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {stats.jobs}
                  </span>
                )}
                {tab.key === "applications" && (
                  <span className="ml-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {stats.apps}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-primary" />
          </div>
        ) : (
          <>
            {activeTab === "jobs" && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">
                    Your Job Listings ({stats.jobs})
                  </h2>
                  <button
                    onClick={() => { setEditJob(null); setShowForm(true); }}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-primary-dark"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    Post New Job
                  </button>
                </div>

                {jobs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02] py-16 px-6 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                      <svg className="h-7 w-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-white">No jobs posted yet</h3>
                    <p className="mt-1 text-sm text-[#8898aa]">Create your first job listing to start receiving applications.</p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-white/10">
                    <table className="w-full">
                      <thead className="border-b border-white/10 bg-white/[0.02]">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Job</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Status</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Posted</th>
                          <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {jobs.map((job) => (
                          <tr key={job.id} className="hover:bg-white/[0.02]">
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-white">{job.title}</p>
                                <div className="mt-0.5 flex items-center gap-2 text-xs text-[#8898aa]">
                                  <span>{job.company}</span>
                                  {job.location && <span>&middot; {job.location}</span>}
                                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-xs">{job.job_type}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                                job.expires_at && new Date(job.expires_at) < new Date()
                                  ? "bg-rose-500/10 text-rose-500"
                                  : "bg-emerald-500/10 text-emerald-500"
                              }`}>
                                {job.expires_at && new Date(job.expires_at) < new Date() ? "Expired" : "Active"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#8898aa]">
                              {new Date(job.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => { setEditJob({
                                    id: job.id,
                                    title: job.title,
                                    company: job.company,
                                    location: job.location,
                                    job_type: job.job_type,
                                    salary_range: job.salary_range,
                                    skills: job.skills ?? [],
                                    description: job.description ?? "",
                                    apply_url: job.apply_url ?? "",
                                    apply_email: job.apply_email ?? "",
                                    source: job.source,
                                    employer_id: job.employer_id,
                                    expires_at: job.expires_at,
                                    expires_in_days: 30,
                                    created_at: job.created_at,
                                  }); setShowForm(true); }}
                                  className="rounded p-1.5 text-[#8898aa] hover:bg-white/10 hover:text-white"
                                  title="Edit"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => setShowDeleteConfirm(job)}
                                  className="rounded p-1.5 text-[#8898aa] hover:bg-rose-500/10 hover:text-rose-400"
                                  title="Delete"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                  </svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === "applications" && (
              <div>
                <h2 className="mb-4 text-lg font-semibold text-white">
                  Applications Received ({stats.apps})
                </h2>

                {applications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02] py-16 px-6 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-500/10">
                      <svg className="h-7 w-7 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21.75 9v.906a2.25 2.25 0 01-1.183 1.981l-6.478 3.488M2.25 9v.906a2.25 2.25 0 001.183 1.981l6.478 3.488m8.839 2.51l-4.66-2.51m0 0l-1.023-.55M8.28 15.447l-1.023.55m0 0l-4.66 2.51M21.75 12v3.75a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V12" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-white">No applications yet</h3>
                    <p className="mt-1 text-sm text-[#8898aa]">Applications from candidates will appear here.</p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-white/10">
                    <table className="w-full">
                      <thead className="border-b border-white/10 bg-white/[0.02]">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Applicant</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Job</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Status</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Date</th>
                          <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {applications.map((app) => (
                          <tr key={app.id} className="hover:bg-white/[0.02]">
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-white">{app.applicant_name || app.applicant_email}</p>
                                <p className="text-xs text-[#8898aa]">{app.applicant_email}</p>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <p className="text-sm text-white">{app.job_title}</p>
                              <p className="text-xs text-[#8898aa]">{app.company}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${statusColors[app.status] || "bg-zinc-500/10 text-zinc-500"}`}>
                                {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#8898aa]">
                              {new Date(app.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => setShowApplicationDetail(app)}
                                  className="rounded p-1.5 text-[#8898aa] hover:bg-white/10 hover:text-white"
                                  title="View Details"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  </svg>
                                </button>
                                <select
                                  value={app.status}
                                  onChange={(e) => handleUpdateStatus(app.id, e.target.value)}
                                  disabled={actionLoading === app.id}
                                  className="cursor-pointer rounded border border-white/10 bg-transparent px-2 py-1 text-xs text-[#8898aa] focus:outline-none disabled:opacity-50"
                                >
                                  <option value="pending">Pending</option>
                                  <option value="reviewed">Reviewed</option>
                                  <option value="accepted">Accepted</option>
                                  <option value="rejected">Rejected</option>
                                </select>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === "stats" && (
              <div>
                <h2 className="mb-4 text-lg font-semibold text-white">Dashboard Stats</h2>
                <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  {[
                    { label: "Jobs Posted", value: stats.jobs, color: "text-primary" },
                    { label: "Applications", value: stats.apps, color: "text-blue-400" },
                    { label: "Pending", value: stats.pending, color: "text-amber-400" },
                    { label: "Reviewed", value: stats.reviewed, color: "text-blue-400" },
                    { label: "Accepted", value: stats.accepted, color: "text-emerald-400" },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                      <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
                      <p className="mt-1 text-xs text-[#8898aa]">{s.label}</p>
                    </div>
                  ))}
                </div>
                <div className="grid gap-4 sm:grid-cols-4">
                  <Link href="/profile" className="group flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-all hover:border-primary/30 hover:bg-white/[0.04]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-white">Profile</p>
                      <p className="text-[12px] text-[#8898aa]">Company info</p>
                    </div>
                  </Link>
                  <Link href="/applications" className="group flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-all hover:border-primary/30 hover:bg-white/[0.04]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-white">My Applications</p>
                      <p className="text-[12px] text-[#8898aa]">View your apps</p>
                    </div>
                  </Link>
                  <Link href="/jobs" className="group flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-all hover:border-primary/30 hover:bg-white/[0.04]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-white">Browse Jobs</p>
                      <p className="text-[12px] text-[#8898aa]">Find talent</p>
                    </div>
                  </Link>
                  <Link href="/roadmap" className="group flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-all hover:border-primary/30 hover:bg-white/[0.04]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-white">Skill Roadmap</p>
                      <p className="text-[12px] text-[#8898aa]">Learn more</p>
                    </div>
                  </Link>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <JobFormModal
        open={showForm}
        onClose={() => { setShowForm(false); setEditJob(null); }}
        onCreated={loadAll}
        onUpdated={loadAll}
        editJob={editJob}
      />

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Delete Job</h3>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Are you sure you want to delete &quot;{showDeleteConfirm.title}&quot;? This cannot be undone.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm.id)}
                disabled={actionLoading === showDeleteConfirm.id}
                className="flex-1 rounded-lg bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
              >
                {actionLoading === showDeleteConfirm.id ? "..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showApplicationDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Application Details</h3>
              <button
                onClick={() => setShowApplicationDetail(null)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-zinc-200/60 p-4 dark:border-zinc-700">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Applicant</h4>
                <div className="mt-2 grid gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Name:</span>
                    <span className="font-medium">{showApplicationDetail.applicant_name || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Email:</span>
                    <span className="font-medium">{showApplicationDetail.applicant_email}</span>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200/60 p-4 dark:border-zinc-700">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Job</h4>
                <div className="mt-2 grid gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Title:</span>
                    <span className="font-medium">{showApplicationDetail.job_title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Company:</span>
                    <span className="font-medium">{showApplicationDetail.company}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Salary:</span>
                    <span>{showApplicationDetail.salary || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Method:</span>
                    <span className="capitalize">{showApplicationDetail.method}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Status:</span>
                    <span className={`rounded px-2 py-0.5 text-xs font-medium ${statusColors[showApplicationDetail.status]}`}>
                      {showApplicationDetail.status.charAt(0).toUpperCase() + showApplicationDetail.status.slice(1)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Applied:</span>
                    <span>{new Date(showApplicationDetail.created_at).toLocaleString()}</span>
                  </div>
                </div>
              </div>
              {showApplicationDetail.cv_url && (
                <div className="rounded-xl border border-zinc-200/60 p-4 dark:border-zinc-700">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Resume</h4>
                  <div className="mt-2">
                    <a href={showApplicationDetail.cv_url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                      View Resume
                    </a>
                  </div>
                </div>
              )}
              {showApplicationDetail.cover_letter && (
                <div className="rounded-xl border border-zinc-200/60 p-4 dark:border-zinc-700">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Cover Letter</h4>
                  <p className="mt-2 max-h-48 overflow-y-auto text-sm text-zinc-600 dark:text-zinc-400">
                    {showApplicationDetail.cover_letter}
                  </p>
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <select
                  value={showApplicationDetail.status}
                  onChange={(e) => handleUpdateStatus(showApplicationDetail.id, e.target.value)}
                  disabled={actionLoading === showApplicationDetail.id}
                  className="flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                >
                  <option value="pending">Pending</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                </select>
                <button
                  onClick={() => setShowApplicationDetail(null)}
                  className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}
