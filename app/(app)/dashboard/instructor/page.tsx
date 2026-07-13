"use client";

/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import CourseFormModal from "./_components/CourseFormModal";

interface Course {
  id: number;
  title: string;
  url: string;
  platform: string;
  duration: string;
  level: string;
  description: string;
  instructor: string;
  created_at: string;
}

const TABS = [
  { key: "courses", label: "My Courses" },
  { key: "stats", label: "Stats" },
];

const levelColors: Record<string, string> = {
  beginner: "bg-emerald-500/10 text-emerald-400",
  intermediate: "bg-amber-500/10 text-amber-400",
  advanced: "bg-rose-500/10 text-rose-400",
};

export default function InstructorDashboardPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("courses");

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editCourse, setEditCourse] = useState<Course | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<Course | null>(null);

  const [stats, setStats] = useState({ courses: 0, employees: 0, applications: 0 });

  const loadCourses = useCallback(async () => {
    try {
      const res = await fetch("/api/instructor/courses");
      const data = await res.json();
      if (res.ok) {
        const courses = (data.courses ?? []).map((c: Record<string, unknown>) => ({
          ...c,
          duration: (c.duration as string) ?? "",
          description: (c.description as string) ?? "",
        }));
        setCourses(courses);
      }
    } catch { /* ignore */ }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/instructor/stats");
      const data = await res.json();
      if (res.ok) {
        setStats({
          courses: data.coursesCount ?? 0,
          employees: data.totalEmployees ?? 0,
          applications: data.totalApplications ?? 0,
        });
      }
    } catch { /* ignore */ }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadCourses(), loadStats()]);
    setLoading(false);
  }, [loadCourses, loadStats]);

  useEffect(() => {
    if (sessionStatus === "loading") return;
    if (!session) { router.push("/login"); return; }
    if (session.user?.role !== "instructor") { router.push("/dashboard"); return; }
    loadAll();
  }, [session, sessionStatus, router, loadAll]);

  const handleDelete = async (courseId: number) => {
    setActionLoading(courseId);
    try {
      const res = await fetch(`/api/instructor/courses/${courseId}`, { method: "DELETE" });
      if (res.ok) {
        setCourses((prev) => prev.filter((c) => c.id !== courseId));
      }
    } catch { /* ignore */ }
    setActionLoading(null);
    setShowDeleteConfirm(null);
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
          <h1 className="text-2xl font-semibold text-white">Instructor Dashboard</h1>
          <p className="mt-1 text-[14px] text-[#8898aa]">
            Manage your courses and monitor platform activity.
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
                {tab.key === "courses" && (
                  <span className="ml-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {stats.courses}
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
            {activeTab === "courses" && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">
                    Your Courses ({stats.courses})
                  </h2>
                  <button
                    onClick={() => { setEditCourse(null); setShowForm(true); }}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-primary-dark"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    Add New Course
                  </button>
                </div>

                {courses.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02] py-16 px-6 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                      <svg className="h-7 w-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-white">No courses yet</h3>
                    <p className="mt-1 text-sm text-[#8898aa]">Add your first course to start sharing with learners.</p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-white/10">
                    <table className="w-full">
                      <thead className="border-b border-white/10 bg-white/[0.02]">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Course</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Level</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Platform</th>
                          <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[#8898aa]">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {courses.map((course) => (
                          <tr key={course.id} className="hover:bg-white/[0.02]">
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-white">{course.title}</p>
                                {course.duration && (
                                  <p className="text-xs text-[#8898aa]">{course.duration}</p>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${levelColors[course.level] || "bg-zinc-500/10 text-zinc-400"}`}>
                                {course.level.charAt(0).toUpperCase() + course.level.slice(1)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-[#8898aa] capitalize">
                              {course.platform}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => { setEditCourse({ ...course, duration: course.duration || "", description: course.description || "" }); setShowForm(true); }}
                                  className="rounded p-1.5 text-[#8898aa] hover:bg-white/10 hover:text-white"
                                  title="Edit"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                                  </svg>
                                </button>
                                <a
                                  href={course.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded p-1.5 text-[#8898aa] hover:bg-white/10 hover:text-white"
                                  title="View"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                                  </svg>
                                </a>
                                <button
                                  onClick={() => setShowDeleteConfirm(course)}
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

            {activeTab === "stats" && (
              <div>
                <h2 className="mb-4 text-lg font-semibold text-white">Dashboard Stats</h2>
                <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    { label: "My Courses", value: stats.courses, color: "text-primary" },
                    { label: "Total Employees", value: stats.employees, color: "text-blue-400" },
                    { label: "Total Applications", value: stats.applications, color: "text-emerald-400" },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                      <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
                      <p className="mt-1 text-xs text-[#8898aa]">{s.label}</p>
                    </div>
                  ))}
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Link href="/profile" className="group flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-all hover:border-primary/30 hover:bg-white/[0.04]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-white">My Profile</p>
                      <p className="text-[12px] text-[#8898aa]">Update your info</p>
                    </div>
                  </Link>
                  <Link href="/roadmap" className="group flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-all hover:border-primary/30 hover:bg-white/[0.04]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-white">Skill Roadmap</p>
                      <p className="text-[12px] text-[#8898aa]">Learning paths</p>
                    </div>
                  </Link>
                  <Link href="/resources" className="group flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-all hover:border-primary/30 hover:bg-white/[0.04]">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-white">Resources</p>
                      <p className="text-[12px] text-[#8898aa]">Materials</p>
                    </div>
                  </Link>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <CourseFormModal
        open={showForm}
        onClose={() => { setShowForm(false); setEditCourse(null); }}
        onCreated={loadAll}
        onUpdated={loadAll}
        editCourse={editCourse}
      />

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Delete Course</h3>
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
    </main>
  );
}
