# Start here

1. Unzip this folder somewhere you keep projects, e.g. `~/vidhi`.
2. In Terminal:
   ```bash
   cd ~/vidhi
   npm install
   npm run dev
   ```
   Open http://localhost:3000 to see the dashboard template running.
3. Start Claude Code in the same folder:
   ```bash
   claude
   ```
   It reads `CLAUDE.md` automatically. A good first message:
   > Read CLAUDE.md and docs/vidhi-demo.html. Do build step 1: port the My tasks screen onto demo data, matching the demo.
4. Later, for the database: create a Supabase project, run `supabase/schema.sql` in its SQL editor, then copy `.env.example` to `.env.local` and fill in the two keys.

What's inside:
- Studio Admin dashboard template (Next.js 16, Tailwind 4, shadcn/ui, recharts charts), MIT licence
- Supabase packages and client setup (`src/lib/supabase/`)
- `supabase/schema.sql`: database for people, tasks, every task event, handoff chains, bookings
- `docs/vidhi-demo.html`: the approved demo, used as the spec
- `CLAUDE.md`: everything decided so far, so Claude Code picks up where we left off
