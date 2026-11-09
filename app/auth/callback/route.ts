import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

/** Google sends the User back here. Only emails on the Invite List become Users. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const fail = (reason: string) => NextResponse.redirect(`${origin}/sign-in?error=${reason}`);
  if (!code) return fail("google");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user?.email) return fail("google");

  const admin = createAdminClient();
  const email = data.user.email.toLowerCase();
  const { data: invite } = await admin.from("invites").select("role").eq("email", email).maybeSingle();

  if (!invite) {
    await supabase.auth.signOut();
    await admin.auth.admin.deleteUser(data.user.id);
    return fail("invite");
  }

  await admin.from("profiles").upsert({ id: data.user.id, email, role: invite.role }, { onConflict: "id" });
  return NextResponse.redirect(`${origin}/`);
}
