import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isAuthenticated, getSessionEmail } from "@/lib/auth";
import { logAuditAction } from "@/lib/audit";
import { createClient } from "@supabase/supabase-js";

/**
 * List users
 * @description Returns paginated user profiles with optional ?status and ?email filters.
 * @tags ["Admin - Users"]
 */
export async function GET(req: NextRequest) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const page = Math.max(1, parseInt(req.nextUrl.searchParams.get("page") ?? "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(req.nextUrl.searchParams.get("pageSize") ?? "10", 10) || 10));
    const status = req.nextUrl.searchParams.get("status") || undefined;
    const email = req.nextUrl.searchParams.get("email") || undefined;
    const role = req.nextUrl.searchParams.get("role") || undefined;

    const supabase = getSupabaseAdmin();

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from("user_profiles")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    if (role) {
      query = query.eq("role", role);
    }

    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    if (email) {
      query = query.ilike("email", `%${email}%`);
    }

    const { data: profiles, count, error } = await query.range(from, to);

    if (error) {
      return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
    }

    const total = count ?? 0;
    const totalPages = Math.ceil(total / pageSize);

    const users = (profiles ?? []).map((p) => ({
      id: p.user_id,
      email: p.email,
      email_verified: true,
      created_at: p.created_at,
      last_sign_in: p.last_scored_at,
      banned: p.status === "banned",
      role: p.role ?? "user",
      profile: p,
    }));

    return NextResponse.json({ users, page, pageSize, total, totalPages });
  } catch (err) {
    console.error("Admin users error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { email, password, role } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    if (!role || !["employee", "instructor", "user"].includes(role)) {
      return NextResponse.json({ error: "Role must be 'employer', 'instructor' or 'user'" }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: existing } = await supabase
      .from("user_profiles")
      .select("user_id")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: "A user with this email already exists" }, { status: 409 });
    }

    const { data: authUser, error: createError } = await supabase.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: true,
    });

    if (createError) {
      return NextResponse.json({ error: createError.message }, { status: 400 });
    }

    if (!authUser.user) {
      return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
    }

    await supabase.from("user_profiles").insert({
      user_id: authUser.user.id,
      email: normalizedEmail,
      role,
      status: "active",
      suitable_title: [],
      target_roles: [],
      preferred_locations: [],
      experience_level: "mid",
      remote_ok: true,
      skills: [],
      languages: [],
      work_experience: [],
      education: [],
      certifications: [],
    });

    const adminEmail = (await getSessionEmail()) ?? "unknown";
    logAuditAction({
      adminEmail,
      action: "user_created",
      targetUserId: authUser.user.id,
      details: `Created ${role} user: ${normalizedEmail}`,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: authUser.user.id,
        email: normalizedEmail,
        role,
      },
    });
  } catch (err) {
    console.error("Admin create user error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
