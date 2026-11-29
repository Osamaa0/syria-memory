# Secure database setup

This migration is prepared for a Supabase/PostgreSQL project. It is not a production database until it is applied to a project with backups, MFA, secrets, monitoring, and a reviewed deployment process.

## Security model

- Public visitors can create only `pending` requests.
- Public visitors cannot read, edit, delete, or publish requests.
- Only users with the server-controlled `app_metadata.role = admin` claim can review requests, access private attachments, write audit logs, and publish memorials.
- Public data is copied into `memorials`; phone numbers, reviewer notes, source notes, and private attachment paths never enter the public table.
- The `memorial-submissions` bucket is private.

## Before applying

1. Create a separate staging project first.
2. Enable MFA for every administrator.
3. Set the admin role through a trusted server or the Supabase dashboard; never through editable user metadata.
4. Keep the service-role key only on a server/Edge Function. Never put it in `main.js`, HTML, or a `VITE_`/`NEXT_PUBLIC_` variable.
5. Configure encrypted backups, retention, alerting, and a restore test.
6. Add a server-side upload endpoint that validates the file signature, MIME type, size, dimensions, filename, and malware scan before creating a private object.
7. Add automated RLS tests for anon and admin access before production.

## Important

Database encryption at rest and TLS are provided by the managed database platform; application-level encryption for phone numbers can be added with a key stored in a server secret manager. Do not commit encryption keys to this repository.

