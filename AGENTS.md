# MAVI ACCESORIOS

Native Next.js storefront for Vercel, with Supabase for catalog data and image
storage and Firebase Authentication for administrator sign-in.

## Architecture

- Public storefront pages live in `src/app/(frontend)/`.
- The custom catalog manager is available at `/admin`.
- Admin APIs live in `src/app/api/admin/`; each catalog mutation validates and
  allowlists fields on the server and requires a Firebase session.
- `SUPABASE_SERVICE_ROLE_KEY` and Firebase Admin credentials are server-only.
  Never expose them to client components or `NEXT_PUBLIC_*` variables.
- `supabase/schema.sql` defines the catalog tables, public read policies, and
  public image bucket. Apply it to a new Supabase project before running the
  storefront or panel.
- Add administrator Firebase UIDs to `ADMIN_FIREBASE_UIDS`; authentication
  alone does not grant catalog access.
- Product and category images are stored in the public Supabase Storage bucket
  named `catalog`.

## Local Development and Deployment

- Install dependencies with `npm install`.
- Run locally with `npm run dev`; build with `npm run build`; serve with `npm start`.
- Configure the variables listed in `.env.example` locally and in Vercel.
- Do not add credentials or real environment values to source control.
- Keep user-facing pages under `src/app/(frontend)/` and API routes under
  `src/app/api/`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
