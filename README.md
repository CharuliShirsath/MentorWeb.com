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

## Put it online
Use a host that runs Node.js and has a permanent disk (a VPS, or a service such as Render or Railway with a disk attached).
Static hosts such as GitHub Pages will not work, because the admin panel has to save files.

| Setting | Value |
| --- | --- |
| Start command | `node server.js` |
| `HOST` | `0.0.0.0` |
| `PORT` | usually set by the host |
| `DATA_DIR` | a folder on the permanent disk, for example `/var/data` |
| `TRUST_PROXY` | `1` when the host puts HTTPS in front of the app |

Always use HTTPS online. Change the first password before sharing the address.

## Files
- `lib/schema.js`: what can be edited. A field added here appears in the admin panel.
- `lib/views.js`: page layout. `public/site.css`: styling. `lib/seed.js`: first-time sample content.
