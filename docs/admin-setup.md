# Setting up the owner dashboard

The dashboard lives at `/admin`. It uses Supabase for login, the database and photo storage.

## First-time setup

1. **Have a running Supabase project.** Set its address and public key in Vercel, using the names under Environment variables below. If a paused Supabase project is connected in Vercel's Storage tab, resume or disconnect it, because Vercel can refuse to deploy while it is paused.
2. **Run the setup script.** In Supabase, open SQL Editor, paste all of [`supabase/setup.sql`](../supabase/setup.sql) and run it. It only adds new tables, and it stops without changing anything if they already exist.
3. **Create the owner's login.** In Supabase, open Authentication > Users > Add user > Create new user. Enter the owner's email and a strong password, and tick Auto Confirm User.
4. **Make that login an admin.** In SQL Editor, run this with the owner's email:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'owner@example.com';
   ```

   It should report one row. To remove an admin later, delete their row from `admin_users`.
5. **Turn off public sign-ups** in Supabase's Authentication settings. Accounts not listed in `admin_users` cannot change anything, so this is an extra precaution.
6. **Redeploy the site** in Vercel, so it reads the new tables.

## Environment variables

| Name | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Address of the Supabase project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public key. The database rules decide what it can do |

Without them the public site shows its built-in content and `/admin` says it is not connected.

## Good to know

- Photo spots are listed in `lib/image-slots.ts`, and services in `lib/services.ts`. Uploaded photos and edited titles and descriptions are linked to a service by its `id`, so do not change an `id` once the site is live.
- Service titles and descriptions are edited under Photos > Services. Prices and durations are still in `lib/services.ts`.
- Deleting a stylist hides the service cards that belong to them.
- If the database is unavailable, the public site keeps serving its last good version.
