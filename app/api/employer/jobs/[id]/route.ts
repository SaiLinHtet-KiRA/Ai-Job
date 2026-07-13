import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/next-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    const supabase = getSupabaseAdmin();

    const { data: existing } = await supabase
      .from("job_listings")
      .select("id, employer_id")
      .eq("id", id)
      .single();

    if (!existing) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (existing.employer_id !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const update: Record<string, unknown> = {};
    if (body.title !== undefined) update.title = body.title;
    if (body.company !== undefined) update.company = body.company;
    if (body.location !== undefined) update.location = body.location;
    if (body.job_type !== undefined) update.job_type = body.job_type;
    if (body.salary_range !== undefined) update.salary_range = body.salary_range;
    if (body.skills !== undefined) update.skills = body.skills;
    if (body.description !== undefined) update.description = body.description;
    if (body.apply_url !== undefined) update.apply_url = body.apply_url;
    if (body.apply_email !== undefined) update.apply_email = body.apply_email;
    if (body.expires_in_days !== undefined) {
      update.expires_at = new Date(Date.now() + body.expires_in_days * 24 * 60 * 60 * 1000).toISOString();
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("job_listings")
      .update(update)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const supabase = getSupabaseAdmin();

    const { data: existing } = await supabase
      .from("job_listings")
      .select("id, employer_id")
      .eq("id", id)
      .single();

    if (!existing) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (existing.employer_id !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { error } = await supabase
      .from("job_listings")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
