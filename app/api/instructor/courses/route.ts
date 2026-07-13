import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/next-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { courseCreateSchema, formatZodError } from "@/lib/validations";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    const { data: courses, error, count } = await supabase
      .from("courses")
      .select("*", { count: "exact" })
      .eq("instructor", session.user.email ?? "")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      courses: courses ?? [],
      total: count ?? 0,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = courseCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed) }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("courses")
      .insert({
        title: parsed.data.title,
        url: parsed.data.url,
        platform: parsed.data.platform ?? "other",
        duration: parsed.data.duration ?? null,
        level: parsed.data.level ?? "beginner",
        description: parsed.data.description ?? null,
        instructor: session.user.email ?? "",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (parsed.data.roles && parsed.data.roles.length > 0) {
      const roleInserts = parsed.data.roles.map((r) => ({
        role: r.role,
        course_id: data.id,
        sort_order: r.sort_order ?? 0,
      }));
      await supabase.from("role_courses").insert(roleInserts);
    }

    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
