"use client";

/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Pagination } from "@/components/ui/Pagination";

interface UserProfile {
  user_id: string;
  email: string;
  suitable_title: string[];
  experience_level: string;
  target_roles: string[];
  preferred_locations: string[];
  remote_ok: boolean;
  cv_file_url: string | null;
  cv_text: string | null;
  last_scored_at: string | null;
  updated_at: string | null;
}

interface User {
  id: string;
  email: string;
  email_verified: boolean;
  created_at: string;
  last_sign_in: string | null;
  banned: boolean;
  role: string;
  profile: UserProfile | null;
}

const PAGE_SIZE = 10;

const thClass =
  "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400";
const tdClass = "px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300";

const TABS = [
  { key: "", label: "All" },
  { key: "user", label: "Users" },
  { key: "employee", label: "Employers" },
  { key: "instructor", label: "Instructors" },
] as const;

export default function UsersPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const statusFromUrl = searchParams.get("status") ?? "all";
  const emailFromUrl = searchParams.get("email") ?? "";
  const roleFromUrl = searchParams.get("role") ?? "";

  const [users, setUsers] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [bannedCount, setBannedCount] = useState(0);
  const [statsTotal, setStatsTotal] = useState(0);
  const [employeeCount, setEmployeeCount] = useState(0);
  const [instructorCount, setInstructorCount] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(emailFromUrl);
  const [statusFilter, setStatusFilter] = useState(statusFromUrl);
  const [roleFilter, setRoleFilter] = useState(roleFromUrl);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmBan, setConfirmBan] = useState<{ userId: string; ban: boolean } | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createRole, setCreateRole] = useState(roleFromUrl);
  const [createError, setCreateError] = useState("");
  const [createLoading, setCreateLoading] = useState(false);
  const [createSuccess, setCreateSuccess] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const loadUsers = useCallback(async (p: number, status: string, role: string, email?: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    try {
      const url = new URL("/api/admin/users", window.location.origin);
      url.searchParams.set("page", String(p));
      url.searchParams.set("pageSize", String(PAGE_SIZE));
      if (role) {
        url.searchParams.set("role", role);
      }
      if (status !== "all") {
        url.searchParams.set("status", status);
      }
      if (email) {
        url.searchParams.set("email", email);
      }
      const res = await fetch(url.toString(), { signal: controller.signal });
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users);
        setPage(data.page);
        setTotalPages(data.totalPages);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/users/stats")
      .then((r) => r.json())
      .then((d) => {
        if (d.total !== undefined) {
          setStatsTotal(d.total);
          setActiveCount(d.activeCount ?? 0);
          setBannedCount(d.bannedCount ?? 0);
          setEmployeeCount(d.employeeCount ?? 0);
          setInstructorCount(d.instructorCount ?? 0);
          setUserCount(d.userCount ?? 0);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setStatusFilter(statusFromUrl);
    setSearch(emailFromUrl);
    setRoleFilter(roleFromUrl);
    setPage(1);
    setCreateRole(roleFromUrl);
    loadUsers(1, statusFromUrl, roleFromUrl, emailFromUrl || undefined);
  }, [statusFromUrl, emailFromUrl, roleFromUrl, loadUsers]);

  const handleTabChange = (role: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (role) {
      params.set("role", role);
    } else {
      params.delete("role");
    }
    params.delete("status");
    params.delete("email");
    router.replace(`/admin/users?${params.toString()}`, { scroll: false });
  };

  const handlePageChange = (p: number) => {
    if (p < 1 || p > totalPages) return;
    loadUsers(p, statusFilter, roleFilter, search || undefined);
  };

  const handleBan = async (userId: string, ban: boolean) => {
    setActionLoading(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: ban ? "ban" : "unban" }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId ? { ...u, banned: ban } : u,
          ),
        );
        if (selectedUser?.id === userId) {
          setSelectedUser((prev) => (prev ? { ...prev, banned: ban } : null));
        }
      }
    } catch {
      // ignore
    } finally {
      setActionLoading(null);
    }
  };

  const handleCreateUser = async () => {
    setCreateError("");
    setCreateLoading(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: createEmail, password: createPassword, role: createRole }),
      });
      const data = await res.json();
      if (res.ok) {
        setCreateSuccess(true);
        setTimeout(() => {
          setShowCreateModal(false);
          setCreateEmail("");
          setCreatePassword("");
          setCreateRole(roleFilter);
          setCreateSuccess(false);
          loadUsers(1, statusFilter, roleFilter, search || undefined);
        }, 1500);
      } else {
        setCreateError(data.error ?? "Failed to create user");
      }
    } catch {
      setCreateError("Network error");
    } finally {
      setCreateLoading(false);
    }
  };

  const exportCSV = () => {
    const headers = [
      "ID",
      "Email",
      "Role",
      "Verified",
      "Status",
      "Created",
      "Last Sign In",
      "Experience",
      "Titles",
    ];
    const rows = users.map((u) => [
      u.id,
      u.email,
      u.role ?? "user",
      u.email_verified,
      u.banned ? "banned" : "active",
      u.created_at,
      u.last_sign_in ?? "",
      u.profile?.experience_level ?? "",
      (u.profile?.suitable_title ?? []).join(";"),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `users-${roleFilter}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  const tabColor =
    roleFilter === "" ? "border-primary text-primary"
    : roleFilter === "instructor" ? "border-purple-500 text-purple-600"
    : roleFilter === "user" ? "border-zinc-500 text-zinc-600"
    : "border-blue-500 text-blue-600";

  const tabBgHover =
    roleFilter === "" ? "hover:text-primary"
    : roleFilter === "instructor" ? "hover:text-purple-500"
    : roleFilter === "user" ? "hover:text-zinc-500"
    : "hover:text-blue-500";

  const statColors =
    roleFilter === "" ? { total: "text-primary", active: "text-emerald-600", banned: "text-rose-600" }
    : roleFilter === "instructor" ? { total: "text-purple-600", active: "text-emerald-600", banned: "text-rose-600" }
    : roleFilter === "user" ? { total: "text-zinc-600", active: "text-emerald-600", banned: "text-rose-600" }
    : { total: "text-blue-600", active: "text-emerald-600", banned: "text-rose-600" };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Users
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setShowCreateModal(true); setCreateRole(roleFilter || "user"); }}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary-dark"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Create {roleFilter === "" ? "User" : roleFilter === "instructor" ? "Instructor" : roleFilter === "user" ? "User" : "Employer"}
          </button>
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition-all hover:border-primary/30 hover:bg-primary/10 hover:text-primary-dark dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
          >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Export CSV
        </button>
        </div>
      </div>

      <div className="mt-6 border-b border-zinc-200 dark:border-zinc-700">
        <nav className="-mb-px flex gap-6">
          {TABS.map((tab) => {
            const isActive = roleFilter === tab.key;
            const count = tab.key === "" ? statsTotal : tab.key === "user" ? userCount : tab.key === "employee" ? employeeCount : instructorCount;
            return (
              <button
                key={tab.key}
                onClick={() => handleTabChange(tab.key)}
                className={`relative flex items-center gap-2 border-b-2 px-1 pb-3 text-sm font-semibold transition-colors ${
                  isActive
                    ? tabColor
                    : `border-transparent text-zinc-500 ${tabBgHover}`
                }`}
              >
                {tab.label}
                <span className={`ml-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                  isActive
                    ? tab.key === "" ? "bg-primary/10" : tab.key === "instructor" ? "bg-purple-500/10" : tab.key === "user" ? "bg-zinc-500/10" : "bg-blue-500/10"
                    : "bg-zinc-100 dark:bg-zinc-800"
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total", value: statsTotal, color: statColors.total },
          { label: "Active", value: activeCount, color: statColors.active },
          { label: "Banned", value: bannedCount, color: statColors.banned },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-zinc-200/60 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/50"
          >
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <input
          type="text"
          placeholder="Search by email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            const params = new URLSearchParams(searchParams.toString());
            if (e.target.value) params.set("email", e.target.value);
            else params.delete("email");
            router.replace(`/admin/users?${params.toString()}`, { scroll: false });
          }}
          className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white sm:w-72"
        />
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-200/60 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900/50">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-primary" />
          </div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-zinc-200/60 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
              <tr>
                <th className={thClass}>User</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Activity</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-sm text-zinc-400">
                    No {roleFilter === "" ? "users" : roleFilter === "instructor" ? "instructors" : roleFilter === "user" ? "users" : "employers"} found
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} onClick={() => setSelectedUser(user)} className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <td className={tdClass}>
                      <div>
                        <p className="font-medium text-zinc-900 dark:text-white">{user.email}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-xs text-zinc-400">{user.id?.slice(0, 8)}...</span>
                          {!user.email_verified && (
                            <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-xs text-amber-600">
                              Unverified
                            </span>
                          )}
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                            user.role === "instructor"
                              ? "bg-purple-500/10 text-purple-600"
                              : user.role === "employee"
                                ? "bg-blue-500/10 text-blue-600"
                                : "bg-zinc-500/10 text-zinc-500"
                          }`}>
                            {user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : "User"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className={tdClass}>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          user.banned
                            ? "bg-rose-500/10 text-rose-600"
                            : user.last_sign_in
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-zinc-500/10 text-zinc-500"
                        }`}
                      >
                        {user.banned ? "Banned" : user.last_sign_in ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className={`${tdClass} text-xs`}>
                      <div className="space-y-1 text-zinc-500 dark:text-zinc-400">
                        <p>Created: {new Date(user.created_at).toLocaleDateString()}</p>
                        <p>
                          Last sign in:{" "}
                          {user.last_sign_in
                            ? new Date(user.last_sign_in).toLocaleDateString()
                            : "Never"}
                        </p>
                      </div>
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-col gap-1.5">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedUser(user); }}
                          className="text-left text-xs text-primary hover:underline"
                        >
                          View Details
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setConfirmBan({ userId: user.id, ban: !user.banned }); }}
                          disabled={actionLoading === user.id}
                          className={`text-left text-xs ${
                            user.banned
                              ? "text-emerald-600 hover:text-emerald-700"
                              : "text-rose-600 hover:text-rose-700"
                          } disabled:opacity-50`}
                        >
                          {actionLoading === user.id
                            ? "..."
                            : user.banned
                              ? "Activate"
                              : "Ban User"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-4">
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          showInfo
        />
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Create {createRole === "instructor" ? "Instructor" : createRole === "user" ? "User" : "Employer"}</h3>
              <button
                onClick={() => { setShowCreateModal(false); setCreateError(""); setCreateSuccess(false); }}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {createSuccess ? (
              <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-center dark:bg-emerald-900/20">
                <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">User created successfully!</p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {createError && (
                  <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-900/20">
                    {createError}
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Email</label>
                  <input
                    type="email"
                    value={createEmail}
                    onChange={(e) => setCreateEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="mt-1 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Password</label>
                  <input
                    type="password"
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="mt-1 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Role</label>
                  <select
                    value={createRole}
                    onChange={(e) => setCreateRole(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  >
                    <option value="employee">Employer</option>
                    <option value="instructor">Instructor</option>
                    <option value="user">User</option>
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => { setShowCreateModal(false); setCreateError(""); }}
                    className="flex-1 rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateUser}
                    disabled={createLoading || !createEmail || !createPassword}
                    className="flex-1 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 hover:bg-primary-dark"
                  >
                    {createLoading ? "Creating..." : "Create User"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {confirmBan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">
              {confirmBan.ban ? "Ban User" : "Activate User"}
            </h3>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              {confirmBan.ban
                ? "Are you sure you want to ban this user? They will no longer be able to sign in."
                : "Are you sure you want to activate this user? Their account will be restored."}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setConfirmBan(null)}
                className="flex-1 rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleBan(confirmBan.userId, confirmBan.ban);
                  setConfirmBan(null);
                }}
                disabled={actionLoading === confirmBan.userId}
                className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                  confirmBan.ban
                    ? "bg-rose-500 hover:bg-rose-600"
                    : "bg-emerald-500 hover:bg-emerald-600"
                }`}
              >
                {actionLoading === confirmBan.userId ? "..." : confirmBan.ban ? "Ban" : "Activate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">User Details</h3>
              <button
                onClick={() => setSelectedUser(null)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-zinc-200/60 p-4 dark:border-zinc-700">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Account</h4>
                <div className="mt-2 grid gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Email:</span>
                    <span className="font-medium">{selectedUser.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">ID:</span>
                    <span className="text-xs">{selectedUser.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Status:</span>
                    <span
                      className={`font-medium capitalize ${
                        selectedUser.banned ? "text-rose-600" : "text-emerald-600"
                      }`}
                    >
                      {selectedUser.banned ? "Banned" : "Active"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Role:</span>
                    <span className="font-medium capitalize">{selectedUser.role || "User"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Verified:</span>
                    <span>{selectedUser.email_verified ? "Yes" : "No"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Created:</span>
                    <span>{new Date(selectedUser.created_at).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Last Sign In:</span>
                    <span>
                      {selectedUser.last_sign_in
                        ? new Date(selectedUser.last_sign_in).toLocaleString()
                        : "Never"}
                    </span>
                  </div>
                </div>
              </div>

              {selectedUser.profile && (
                <div className="rounded-xl border border-zinc-200/60 p-4 dark:border-zinc-700">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Profile</h4>
                  <div className="mt-2 space-y-2 text-sm">
                    <p>
                      <span className="text-zinc-500">Experience:</span>{" "}
                      <span className="capitalize font-medium">{selectedUser.profile.experience_level || "—"}</span>
                    </p>
                    <p>
                      <span className="text-zinc-500">Remote:</span>{" "}
                      <span>{selectedUser.profile.remote_ok ? "Yes" : "No"}</span>
                    </p>
                    <div>
                      <span className="text-zinc-500">Suitable Titles:</span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {selectedUser.profile.suitable_title?.length > 0
                          ? selectedUser.profile.suitable_title.map((t) => (
                              <span key={t} className="rounded bg-blue-500/10 px-2 py-0.5 text-xs text-blue-600 dark:text-blue-400">
                                {t}
                              </span>
                            ))
                          : <span className="text-xs text-zinc-400">—</span>}
                      </div>
                    </div>
                    <div>
                      <span className="text-zinc-500">Target Roles:</span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {(selectedUser.profile.target_roles ?? []).map((r) => (
                          <span key={r} className="rounded bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-zinc-500">Locations:</span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {(selectedUser.profile.preferred_locations ?? []).map((l) => (
                          <span key={l} className="rounded bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">
                            {l}
                          </span>
                        ))}
                      </div>
                    </div>
                    {selectedUser.profile.cv_file_url && (
                      <p>
                        <span className="text-zinc-500">CV:</span>{" "}
                        <a href={selectedUser.profile.cv_file_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          View CV
                        </a>
                      </p>
                    )}
                    {selectedUser.profile.cv_text && (
                      <div>
                        <span className="text-zinc-500">CV Text Preview:</span>
                        <p className="mt-1 max-h-24 overflow-y-auto rounded border border-zinc-200 bg-zinc-50 p-2 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                          {selectedUser.profile.cv_text.slice(0, 300)}{selectedUser.profile.cv_text.length > 300 ? "..." : ""}
                        </p>
                      </div>
                    )}
                    {selectedUser.profile.last_scored_at && (
                      <p>
                        <span className="text-zinc-500">Last Scored:</span>{" "}
                        <span>{new Date(selectedUser.profile.last_scored_at).toLocaleString()}</span>
                      </p>
                    )}
                    <p>
                      <span className="text-zinc-500">Updated:</span>{" "}
                      <span>{selectedUser.profile.updated_at ? new Date(selectedUser.profile.updated_at).toLocaleString() : "—"}</span>
                    </p>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => {
                    handleBan(selectedUser.id, !selectedUser.banned);
                    setSelectedUser(null);
                  }}
                  disabled={actionLoading === selectedUser.id}
                  className={`flex-1 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50 ${
                    selectedUser.banned
                      ? "bg-emerald-500 text-white hover:bg-emerald-600"
                      : "bg-rose-500 text-white hover:bg-rose-600"
                  }`}
                >
                  {actionLoading === selectedUser.id
                    ? "..."
                    : selectedUser.banned
                      ? "Activate User"
                      : "Ban User"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
