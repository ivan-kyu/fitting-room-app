# Supabase for database, auth and file storage

Fitting Room uses one Supabase project (installed through the Vercel Marketplace) for Postgres, authentication and private file storage, instead of separate Vercel Blob, Neon and an auth provider. Base Photos and Looks are private per User, so keeping files, rows and identity in one place lets row-level security guard all three. Sign-in is Google only for the PoC, gated by the Invite List in our own OAuth callback (`app/auth/callback/route.ts`): an email not on the list is signed out and its auth user deleted. We chose this over Supabase's "before user created" auth hook because it needs no dashboard configuration and lives in the repo. Email magic links are the planned upgrade if the project goes public.

## Consequences

- Supabase free projects pause after a period of inactivity; a paused project breaks sign-in for testers until it is resumed or upgraded.
- Generated Looks and Base Photos live in Supabase Storage, not Vercel Blob.
