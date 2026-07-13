import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/next-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { jobListingCreateSchema, formatZodError } from "@/lib/validations";
import { incrementLocationJobsSize, incrementTitleJobsSize } from "@/lib/location";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    const { data: jobs, error, count } = await supabase
      .from("job_listings")
      .select("*", { count: "exact" })
      .eq("employer_id", session.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      jobs: jobs ?? [],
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

    const parsed = jobListingCreateSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed) }, { status: 400 });
    }

    const { expires_in_days, ...rest } = parsed.data;
    const expiresAt = new Date(Date.now() + expires_in_days * 24 * 60 * 60 * 1000).toISOString();

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("job_listings")
      .insert({
        ...rest,
        expires_at: expiresAt,
        employer_id: session.user.id,
        source: "manual",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    incrementLocationJobsSize(rest.location).catch((err) =>
      console.error("Failed to increment location jobs_size:", err)
    );
    incrementTitleJobsSize(rest.title).catch((err) =>
      console.error("Failed to increment title jobs_size:", err)
    );

    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
