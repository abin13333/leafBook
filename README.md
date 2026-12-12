# LeafBook — Digital Bill Book (Next.js + Supabase + PWA)

## Quick Start

1. **Create `.env.local`** (copy from `.env.local.example`) and add your Supabase keys:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
   ```

2. **Install dependencies & run locally**:
   ```powershell
   npm install
   npm run dev
   ```
   Open `http://localhost:3000`.

3. **Deploy Free on Vercel**:
   - Push this folder to GitHub.
   - Import the repo into [Vercel](https://vercel.com) (Hobby tier — free).
   - Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Environment Variables.
   - Click **Deploy**, then open the URL on your phone and tap **Add to Home Screen / Install App**.
