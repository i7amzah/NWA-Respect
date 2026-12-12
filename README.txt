NWA SITE UPDATE - GitHub Pages + Supabase

1) In nwa-config.js, keep the Project URL and replace PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY_HERE with your Supabase Publishable key (the sb_publishable_... key). Never use a Secret key or service_role key.
2) Upload/replace these files in the ROOT of your GitHub repository:
   - index.html
   - admin.html
   - nwa-config.js
3) Open https://i7amzah.github.io/NWA-Respect/admin.html and sign in with the Supabase Auth user you created.
4) Edit content and press Save.

IMPORTANT SECURITY CHECK:
- The SQL policies must restrict INSERT/UPDATE/DELETE to your exact Supabase Auth UID, and allow public SELECT only.
- Do not add any broad write policy for anon or authenticated.
- Supabase Auth signups should remain disabled after creating your own admin user.
- The publishable key is intended for browser use. Never put a Supabase Secret/service_role key in these files.

Images: this first version accepts direct HTTPS image URLs. It does not yet upload files into Supabase Storage.
