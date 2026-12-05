# JK Engine Liton Rangpur

Blue + White responsive health-awareness website with Supabase-powered articles, gallery and admin dashboard.

## Setup
1. Supabase Dashboard → SQL Editor: run `supabase.sql`.
2. Supabase Authentication → Users: create the administrator account.
3. Copy that user's UUID and run the final INSERT statement in `supabase.sql` after replacing the placeholder.
4. `config.js` contains the project's public URL and publishable key. Never put a service-role/secret key in frontend files.
5. Open `admin.html` and sign in with the created administrator account.

## Notes
- RLS is enabled. Only UUIDs explicitly inserted into `admin_users` can manage content.
- Public visitors can read published articles/gallery items.
- Media is currently managed by pasting public image/video URLs. A Supabase Storage bucket and upload UI can be added later.
- The site is an independent awareness platform and does not claim to be Dr. Jahangir Kabir's official website.
- Test the SQL, admin login, and Cloudflare Pages deployment before announcing the site as live.
