# Remembrandt0

An AI-powered narrative adventure built with Expo and React Native.

## Prerequisites

- Node.js 20+
- Docker Desktop (for local Supabase)
- Supabase CLI: `brew install supabase/tap/supabase`

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Copy the example environment file and fill in your values:

```bash
cp .env.example .env.local
```

### 3. Start Local Supabase

```bash
# Start local Supabase (first run downloads Docker images ~5-10 min)
supabase start

# Get your local credentials
supabase status
```

Update `.env.local` with the credentials from `supabase status`:
- `EXPO_PUBLIC_SUPABASE_URL` - API URL (usually `http://127.0.0.1:54321`)
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` - Publishable/Anon key

### 4. Start the App

```bash
npm start
```

## Supabase Commands Reference

| Command | Purpose |
|---------|---------|
| `supabase start` | Start local Supabase stack |
| `supabase stop` | Stop local Supabase stack |
| `supabase status` | Check if services are running |
| `supabase db reset` | Drop and recreate DB, run migrations + seed |
| `supabase db push` | Apply pending migrations |

## Local Supabase URLs

| Service | URL |
|---------|-----|
| **API** | `http://localhost:54321` |
| **Studio** | `http://localhost:54323` |
| **Database** | `postgresql://postgres:postgres@localhost:54322/postgres` |
| **Mailpit** | `http://localhost:54324` |

## Development

```bash
# Start Expo development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android

# Run on Web
npm run web

# Type check
npx tsc --noEmit

# Lint
npx expo lint
```

## Tech Stack

- **Framework**: React Native + Expo (SDK 54)
- **Styling**: NativeWind (Tailwind CSS for React Native)
- **Routing**: Expo Router
- **Backend**: Supabase (Postgres + Auth + Edge Functions)
- **State**: Zustand

## Database Migrations

### Creating Migrations

```bash
# Create a new migration
npm run db:migrate <name>
# or: supabase migration new <name>

# Example: Create a migration for adding a new table
npm run db:migrate add_worlds_table
```

**Naming Conventions:**
- Use `snake_case` for migration names
- Be descriptive: `create_players_table`, `add_index_on_facts_world_id`
- Generated format: `YYYYMMDDHHMMSS_name.sql`

### Applying Migrations

```bash
# Reset database and apply all migrations (development)
npm run db:reset

# Apply pending migrations only
npm run db:push
```

### TypeScript Types

After schema changes, regenerate types:

```bash
npm run db:types
```

This updates `src/types/database.types.ts` with current schema types.

**Using typed client:**

```typescript
import { supabase, Player } from '@/lib/supabase';

// Fully typed queries with autocomplete
const { data: player } = await supabase
  .from('players')
  .select('*')
  .eq('auth_id', userId)
  .single();

// TypeScript knows player is Player | null
if (player) {
  console.log(player.display_name); // Autocomplete works!
}
```

### Migration Best Practices

1. **One migration per logical change** — Don't bundle unrelated changes
2. **Test locally first** — Run `npm run db:reset` before committing
3. **Regenerate types** — Always run `npm run db:types` after schema changes
4. **Never delete migrations** — Create reverse migrations instead

### Troubleshooting

| Issue | Solution |
|-------|----------|
| Migration fails | Check SQL syntax, run `supabase db reset` to start fresh |
| Types don't match schema | Regenerate: `npm run db:types` |
| Supabase not starting | Ensure Docker is running, try `supabase stop && supabase start` |
| RLS blocking queries | Check policies, ensure `auth.uid()` matches your test user |
