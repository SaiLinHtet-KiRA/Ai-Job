"use client";

import { useState, useRef, useEffect, useCallback, useMemo, type FormEvent } from "react";

interface CourseData {
  id?: number;
  title: string;
  url: string;
  platform: string;
  duration: string;
  level: string;
  description: string;
}

interface CourseFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  onUpdated: () => void;
  editCourse?: CourseData | null;
}

const inputClasses =
  "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-primary";

const labelClasses =
  "flex flex-col gap-1 text-sm font-medium text-zinc-700 dark:text-zinc-300";

export default function CourseFormModal({ open, onClose, onCreated, onUpdated, editCourse }: CourseFormModalProps) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [platform, setPlatform] = useState("other");
  const [duration, setDuration] = useState("");
  const [level, setLevel] = useState("beginner");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isEdit = !!editCourse;

  const handleClose = useCallback(() => {
    setError("");
    onClose();
  }, [onClose]);

  const resetForm = useCallback(() => {
    setTitle("");
    setUrl("");
    setPlatform("other");
    setDuration("");
    setLevel("beginner");
    setDescription("");
    setError("");
  }, []);

  const prevOpen = useRef(false);

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") handleClose();
    }
    if (open) {
      document.addEventListener("keydown", handleEsc);
      if (!prevOpen.current) {
        /* eslint-disable react-hooks/set-state-in-effect */
        if (editCourse) {
          setTitle(editCourse.title);
          setUrl(editCourse.url);
          setPlatform(editCourse.platform);
          setDuration(editCourse.duration);
          setLevel(editCourse.level);
          setDescription(editCourse.description);
        } else {
          resetForm();
        }
        /* eslint-enable react-hooks/set-state-in-effect */
      }
      prevOpen.current = true;
    } else {
      prevOpen.current = false;
    }
    return () => document.removeEventListener("keydown", handleEsc);
  }, [open, handleClose, resetForm, editCourse]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setError("Title is required."); return; }
    if (!url.trim()) { setError("URL is required."); return; }

    setLoading(true);
    setError("");

    const body = {
      title: title.trim(),
      url: url.trim(),
      platform,
      duration,
      level,
      description,
    };

    try {
      const apiUrl = isEdit
        ? `/api/instructor/courses/${editCourse!.id}`
        : "/api/instructor/courses";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(apiUrl, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (res.ok) {
        resetForm();
        if (isEdit) onUpdated();
        else onCreated();
        onClose();
      } else {
        setError(data.error || "Failed to save course.");
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div className="flex max-h-[92vh] w-full animate-slide-up flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-zinc-900 sm:max-w-xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-zinc-200/60 px-6 py-4 dark:border-zinc-800">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
            {isEdit ? "Edit Course" : "Add a New Course"}
          </h2>
          <button
            onClick={handleClose}
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <label className={labelClasses}>
            Course Title <span className="text-red-500">*</span>
            <input
              className={inputClasses}
              value={title}
              onChange={(e) => { setTitle(e.target.value); setError(""); }}
              placeholder="React for Beginners"
            />
          </label>

          <label className={labelClasses}>
            Course URL <span className="text-red-500">*</span>
            <input
              className={inputClasses}
              value={url}
              onChange={(e) => { setUrl(e.target.value); setError(""); }}
              placeholder="https://example.com/course"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClasses}>
              Platform
              <select className={inputClasses} value={platform} onChange={(e) => setPlatform(e.target.value)}>
                <option value="udemy">Udemy</option>
                <option value="coursera">Coursera</option>
                <option value="youtube">YouTube</option>
                <option value="pluralsight">Pluralsight</option>
                <option value="linkedin">LinkedIn Learning</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className={labelClasses}>
              Level
              <select className={inputClasses} value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
          </div>

          <label className={labelClasses}>
            Duration
            <input
              className={inputClasses}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 12 hours, 6 weeks"
            />
          </label>

          <label className={labelClasses}>
            Description
            <textarea
              className={`${inputClasses} min-h-[100px] resize-y`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what students will learn..."
            />
          </label>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex gap-3 border-t border-zinc-200/60 pt-4 dark:border-zinc-800">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-semibold text-zinc-600 transition-all hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Saving..." : isEdit ? "Update Course" : "Add Course"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
