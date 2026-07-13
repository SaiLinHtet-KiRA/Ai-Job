"use client";

import { useState, useCallback } from "react";
import type { UserProfile } from "@/lib/user-profile";

export default function InstructorProfileEditor({ profile }: { profile: UserProfile }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: profile.full_name ?? "",
    headline: profile.headline ?? "",
    about: profile.about ?? "",
    location: profile.location ?? "",
    avatar_url: profile.avatar_url ?? "",
    phone: profile.phone ?? "",
    website: profile.website ?? "",
    linkedin_url: profile.linkedin_url ?? "",
    skills: profile.skills ?? [],
  });

  const [newSkill, setNewSkill] = useState("");

  const updateField = useCallback(
    <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const addSkill = () => {
    const s = newSkill.trim();
    if (s && !form.skills.includes(s)) {
      updateField("skills", [...form.skills, s]);
    }
    setNewSkill("");
  };

  const removeSkill = (skill: string) => {
    updateField("skills", form.skills.filter((s) => s !== skill));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: form.full_name || null,
          headline: form.headline || null,
          about: form.about || null,
          location: form.location || null,
          avatar_url: form.avatar_url || null,
          phone: form.phone || null,
          website: form.website || null,
          linkedin_url: form.linkedin_url || null,
          skills: form.skills,
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to save");
      }

      setSuccess("Profile saved.");
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm({
      full_name: profile.full_name ?? "",
      headline: profile.headline ?? "",
      about: profile.about ?? "",
      location: profile.location ?? "",
      avatar_url: profile.avatar_url ?? "",
      phone: profile.phone ?? "",
      website: profile.website ?? "",
      linkedin_url: profile.linkedin_url ?? "",
      skills: profile.skills ?? [],
    });
    setNewSkill("");
    setEditing(false);
    setError(null);
    setSuccess(null);
  };

  const inputClass =
    "w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[14px] text-white placeholder:text-white/30 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30";
  const labelClass = "block text-[12px] font-medium text-white/60 mb-1";

  const displayName = form.full_name || "Instructor";
  const displayHeadline = form.headline || "Add a headline";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-400">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-400">
          {success}
        </div>
      )}

      {/* Profile Header */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <div className="flex items-start gap-5">
          <div className="h-20 w-20 flex-shrink-0 rounded-full bg-primary/20 flex items-center justify-center text-2xl font-bold text-primary overflow-hidden">
            {form.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.avatar_url}
                alt={displayName}
                className="h-20 w-20 rounded-full object-cover"
              />
            ) : (
              initials
            )}
          </div>

          <div className="flex-1 min-w-0">
            {editing ? (
              <input
                className={`${inputClass} text-xl font-semibold`}
                value={form.full_name}
                onChange={(e) => updateField("full_name", e.target.value)}
                placeholder="Full Name"
              />
            ) : (
              <h1 className="text-2xl font-semibold text-white truncate">
                {displayName}
              </h1>
            )}

            {editing ? (
              <input
                className={`${inputClass} mt-1`}
                value={form.headline}
                onChange={(e) => updateField("headline", e.target.value)}
                placeholder="e.g. Senior Data Science Instructor"
              />
            ) : (
              <p className="mt-0.5 text-[14px] text-white/70">
                {displayHeadline}
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#8898aa]">
              {editing ? (
                <input
                  className={`${inputClass} w-40`}
                  value={form.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  placeholder="Location"
                />
              ) : (
                form.location && <span>{form.location}</span>
              )}
              {!editing && form.website && (
                <a
                  href={form.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {form.website.replace(/^https?:\/\//, "")}
                </a>
              )}
              {!editing && profile.email && (
                <span>{profile.email}</span>
              )}
            </div>

            {editing && (
              <div className="mt-2">
                <label className={labelClass}>Avatar URL</label>
                <input
                  className={inputClass}
                  value={form.avatar_url}
                  onChange={(e) => updateField("avatar_url", e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {editing ? (
              <>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="rounded-lg bg-primary px-4 py-2 text-[13px] font-medium text-white hover:brightness-110 transition-colors disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-lg border border-white/20 px-4 py-2 text-[13px] text-white/70 hover:border-white/40 hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="rounded-lg border border-white/20 px-4 py-2 text-[13px] text-white/70 hover:border-white/40 hover:text-white transition-colors"
              >
                Edit Profile
              </button>
            )}
          </div>
        </div>
      </div>

      {/* About / Bio */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="text-lg font-semibold text-white">About Me</h2>
        {editing ? (
          <textarea
            className={`${inputClass} mt-3 min-h-[120px] resize-y`}
            value={form.about}
            onChange={(e) => updateField("about", e.target.value)}
            placeholder="Tell students about your background, teaching philosophy, and experience..."
          />
        ) : (
          <p className="mt-3 text-[14px] text-white/70 leading-relaxed whitespace-pre-wrap">
            {form.about || <span className="text-[#8898aa] italic">No bio yet.</span>}
          </p>
        )}
      </div>

      {/* Expertise / Skills */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="text-lg font-semibold text-white">Expertise</h2>
        {form.skills.length === 0 && (
          <p className="mt-3 text-[13px] text-[#8898aa] italic">No expertise topics added yet.</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {form.skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[13px] text-primary"
            >
              {skill}
              {editing && (
                <button
                  type="button"
                  onClick={() => removeSkill(skill)}
                  className="text-primary/60 hover:text-primary"
                >
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </span>
          ))}
        </div>
        {editing && (
          <div className="mt-3 flex items-center gap-2">
            <input
              className={`${inputClass} max-w-[200px]`}
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
              placeholder="Add a topic..."
            />
            <button
              type="button"
              onClick={addSkill}
              className="rounded-lg border border-white/20 px-3 py-1.5 text-[12px] text-white/70 hover:border-white/40 hover:text-white transition-colors"
            >
              Add
            </button>
          </div>
        )}
      </div>

      {/* Contact Info */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="text-lg font-semibold text-white">Contact Info</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Email</label>
            <p className="text-[14px] text-white/50">{profile.email}</p>
          </div>
          <div>
            <label className={labelClass}>Phone</label>
            {editing ? (
              <input
                className={inputClass}
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="+1 234 567 8900"
              />
            ) : (
              <p className="text-[14px] text-white/70">
                {form.phone || <span className="text-white/30">—</span>}
              </p>
            )}
          </div>
          <div>
            <label className={labelClass}>Website</label>
            {editing ? (
              <input
                className={inputClass}
                value={form.website}
                onChange={(e) => updateField("website", e.target.value)}
                placeholder="https://yoursite.com"
              />
            ) : form.website ? (
              <a
                href={form.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[14px] text-primary hover:underline"
              >
                {form.website.replace(/^https?:\/\//, "")}
              </a>
            ) : (
              <p className="text-[14px] text-white/30">—</p>
            )}
          </div>
          <div>
            <label className={labelClass}>LinkedIn</label>
            {editing ? (
              <input
                className={inputClass}
                value={form.linkedin_url}
                onChange={(e) => updateField("linkedin_url", e.target.value)}
                placeholder="https://linkedin.com/in/..."
              />
            ) : form.linkedin_url ? (
              <a
                href={form.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[14px] text-primary hover:underline"
              >
                View Profile
              </a>
            ) : (
              <p className="text-[14px] text-white/30">—</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
