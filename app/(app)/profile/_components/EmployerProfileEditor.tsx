"use client";

import { useState, useCallback } from "react";
import type { UserProfile } from "@/lib/user-profile";

const COMPANY_SIZES = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000-5000",
  "5000+",
];

export default function EmployerProfileEditor({ profile }: { profile: UserProfile }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    company_name: profile.company_name ?? "",
    logo_url: profile.logo_url ?? "",
    about: profile.about ?? "",
    location: profile.location ?? "",
    website: profile.website ?? "",
    phone: profile.phone ?? "",
    linkedin_url: profile.linkedin_url ?? "",
    industry: profile.industry ?? "",
    company_size: profile.company_size ?? "",
    founded_year: profile.founded_year ?? "",
  });

  const updateField = useCallback(
    <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: form.company_name || null,
          logo_url: form.logo_url || null,
          about: form.about || null,
          location: form.location || null,
          website: form.website || null,
          phone: form.phone || null,
          linkedin_url: form.linkedin_url || null,
          industry: form.industry || null,
          company_size: form.company_size || null,
          founded_year: form.founded_year || null,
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
      company_name: profile.company_name ?? "",
      logo_url: profile.logo_url ?? "",
      about: profile.about ?? "",
      location: profile.location ?? "",
      website: profile.website ?? "",
      phone: profile.phone ?? "",
      linkedin_url: profile.linkedin_url ?? "",
      industry: profile.industry ?? "",
      company_size: profile.company_size ?? "",
      founded_year: profile.founded_year ?? "",
    });
    setEditing(false);
    setError(null);
    setSuccess(null);
  };

  const inputClass =
    "w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[14px] text-white placeholder:text-white/30 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30";
  const labelClass = "block text-[12px] font-medium text-white/60 mb-1";

  const companyName = form.company_name || "Company Name";
  const companyInitial =
    companyName.charAt(0).toUpperCase() || "C";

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

      {/* Company Header */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <div className="flex items-start gap-5">
          <div className="h-20 w-20 flex-shrink-0 rounded-xl bg-primary/20 flex items-center justify-center text-2xl font-bold text-primary overflow-hidden">
            {form.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.logo_url}
                alt={companyName}
                className="h-20 w-20 rounded-xl object-cover"
              />
            ) : (
              companyInitial
            )}
          </div>

          <div className="flex-1 min-w-0">
            {editing ? (
              <input
                className={`${inputClass} text-xl font-semibold`}
                value={form.company_name}
                onChange={(e) => updateField("company_name", e.target.value)}
                placeholder="Company Name"
              />
            ) : (
              <h1 className="text-2xl font-semibold text-white truncate">
                {companyName}
              </h1>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#8898aa]">
              {editing ? (
                <input
                  className={`${inputClass} w-48`}
                  value={form.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  placeholder="Location"
                />
              ) : (
                form.location && <span>{form.location}</span>
              )}
              {!editing && form.industry && (
                <span className="rounded bg-white/10 px-2 py-0.5 text-xs">{form.industry}</span>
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
            </div>

            {editing && (
              <div className="mt-2">
                <label className={labelClass}>Logo URL</label>
                <input
                  className={inputClass}
                  value={form.logo_url}
                  onChange={(e) => updateField("logo_url", e.target.value)}
                  placeholder="https://example.com/logo.png"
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
        <h2 className="text-lg font-semibold text-white">About the Company</h2>
        {editing ? (
          <textarea
            className={`${inputClass} mt-3 min-h-[120px] resize-y`}
            value={form.about}
            onChange={(e) => updateField("about", e.target.value)}
            placeholder="Tell candidates about your company, mission, and culture..."
          />
        ) : (
          <p className="mt-3 text-[14px] text-white/70 leading-relaxed whitespace-pre-wrap">
            {form.about || <span className="text-[#8898aa] italic">No company description yet.</span>}
          </p>
        )}
      </div>

      {/* Company Details */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="text-lg font-semibold text-white">Company Details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Industry</label>
            {editing ? (
              <input
                className={inputClass}
                value={form.industry}
                onChange={(e) => updateField("industry", e.target.value)}
                placeholder="e.g. Technology, Healthcare, Finance"
              />
            ) : (
              <p className="text-[14px] text-white/70">
                {form.industry || <span className="text-white/30">—</span>}
              </p>
            )}
          </div>
          <div>
            <label className={labelClass}>Company Size</label>
            {editing ? (
              <select
                className={inputClass}
                value={form.company_size}
                onChange={(e) => updateField("company_size", e.target.value)}
              >
                <option value="" className="bg-[#0a2540]">Select size...</option>
                {COMPANY_SIZES.map((size) => (
                  <option key={size} value={size} className="bg-[#0a2540]">
                    {size} employees
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-[14px] text-white/70">
                {form.company_size ? `${form.company_size} employees` : <span className="text-white/30">—</span>}
              </p>
            )}
          </div>
          <div>
            <label className={labelClass}>Founded Year</label>
            {editing ? (
              <input
                className={inputClass}
                value={form.founded_year}
                onChange={(e) => updateField("founded_year", e.target.value)}
                placeholder="e.g. 2020"
              />
            ) : (
              <p className="text-[14px] text-white/70">
                {form.founded_year || <span className="text-white/30">—</span>}
              </p>
            )}
          </div>
        </div>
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
                placeholder="https://yourcompany.com"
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
                placeholder="https://linkedin.com/company/..."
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
