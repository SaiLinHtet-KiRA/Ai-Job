import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/next-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    const { data: myJobs } = await supabase
      .from("job_listings")
      .select("id")
      .eq("employer_id", session.user.id);

    const jobIds = (myJobs ?? []).map((j) => j.id);

    if (jobIds.length === 0) {
      return NextResponse.json({ applications: [] });
    }

    const { data: applications, error } = await supabase
      .from("applications")
      .select("*")
      .in("job_id", jobIds)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    const enriched = await Promise.all(
      (applications ?? []).map(async (app) => {
        let jobTitle = app.position ?? "";
        const { data: existingJob } = await supabase
          .from("job_listings")
          .select("title, company")
          .eq("id", app.job_id)
          .maybeSingle();

        if (existingJob) {
          jobTitle = existingJob.title;
        }

        let applicantName = app.name ?? "";
        const applicantEmail = app.email ?? "";
        let avatarUrl: string | null = null;

        if (app.user_id) {
          const { data: profile } = await adminClient
            .from("user_profiles")
            .select("full_name, avatar_url")
            .eq("user_id", app.user_id)
            .maybeSingle();

          if (profile) {
            applicantName = profile.full_name || applicantName;
            avatarUrl = profile.avatar_url;
          }
        }

        return {
          id: app.id,
          job_id: app.job_id,
          job_title: jobTitle,
          company: existingJob?.company ?? "",
          applicant_name: applicantName,
          applicant_email: applicantEmail,
          avatar_url: avatarUrl,
          method: app.method,
          status: app.status,
          cv_url: app.cv_url,
          cover_letter: app.cover_letter,
          salary: app.salary,
          created_at: app.created_at,
        };
      }),
    );

    return NextResponse.json({ applications: enriched });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
