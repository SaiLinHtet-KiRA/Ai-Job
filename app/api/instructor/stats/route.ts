import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/next-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    const [coursesResult, usersResult, appsResult] = await Promise.all([
      supabase
        .from("courses")
        .select("*", { count: "exact", head: true })
        .eq("instructor", session.user.email ?? ""),
      supabase
        .from("user_profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "employee"),
      supabase
        .from("applications")
        .select("*", { count: "exact", head: true }),
    ]);

    return NextResponse.json({
      coursesCount: coursesResult.count ?? 0,
      totalEmployees: usersResult.count ?? 0,
      totalApplications: appsResult.count ?? 0,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
