# Mentorship website

## Start it
Double-click `start.bat` (or run `node server.js`). Needs Node.js 20 or newer. Nothing else to install.

- Website: http://localhost:3000
- Admin panel: http://localhost:3000/admin
- First password: open `data/FIRST-LOGIN.txt`, then change it under **Password and versions**.

## Your data
Everything you add is in the `data` folder: website content, photos, applications and earlier versions.
Copy that folder to back up. It holds personal details from applications, so keep it private.

**Forgot the password?** Stop the site, delete `data/auth.json`, start it again, and a new `FIRST-LOGIN.txt` appears.

## Put it online for free (Render + Supabase)
1. **Supabase:** create a project, open **SQL Editor**, paste everything from `supabase.sql` and click **Run**.
2. **Render:** New > Web Service, choose this repository. Language `Node`, build command `npm install`, start command `node server.js`, instance type **Free**.
3. Add these environment variables in Render:

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | your project URL, like `https://abcd.supabase.co` |
| `SUPABASE_KEY` | the **secret** key from Settings > API Keys. Never share it or put it in a file here. |
| `ADMIN_PASSWORD` | the password you want for the admin panel, at least 10 characters |

4. To bring content from your computer: in the admin panel there, **Password and versions > Download a copy**. In the online admin panel, **Upload a copy**.

`ADMIN_PASSWORD` is only used the first time. After that, change it in the admin panel.
**Forgot the online password?** In Supabase, Table Editor > `site_data`, delete the row named `auth`, then restart the site in Render.

Limits of the free plans: the site sleeps after 15 minutes without visitors and takes about a minute to wake. Supabase pauses a project after a week without use; open Supabase and click Restore.

## Put it online on a paid server
Any host with Node.js and a permanent disk works without Supabase. Set `HOST=0.0.0.0`, `DATA_DIR` to a folder on that disk, and `TRUST_PROXY=1` if the host puts HTTPS in front of the app.

## Files
- `lib/schema.js`: what can be edited. A field added here appears in the admin panel.
- `lib/db.js`: where data is kept, a folder or Supabase.
- `lib/views.js`: page layout. `public/site.css`: styling. `lib/seed.js`: first-time sample content.
