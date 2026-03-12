# SaveLayer — Project Context for Claude Code

## What is SaveLayer?

SaveLayer is a bookmark manager that saves content from any URL (articles, tweets,
YouTube videos, Reddit posts, LinkedIn posts). Every save is automatically scraped,
summarised by Claude AI, and tagged. Users access their library via a React web app
and save new content via a Chrome extension.

## Tech Stack

- **Backend**: Node.js + Express, deployed on Railway
- **Frontend**: React + Vite + Tailwind CSS, deployed on Vercel
- **Database + Auth**: Supabase (PostgreSQL + Supabase Auth)
- **AI**: Claude API (Haiku for saves/search, Sonnet for digests)
- **Extension**: Chrome Manifest V3

## Database Schema

### `saves` table

```sql
CREATE TABLE saves (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  url          text NOT NULL,
  title        text,
  summary      text,
  tags         text[],
  platform     text CHECK (platform IN ('twitter','linkedin','youtube','reddit','web')),
  content_snapshot text,
  read_time    integer,
  saved_at     timestamptz DEFAULT now(),
  is_read      boolean DEFAULT false
);

CREATE INDEX saves_user_id_idx ON saves(user_id);
CREATE INDEX saves_saved_at_idx ON saves(saved_at DESC);
```

## Platform Detection Logic

```js
function detectPlatform(url) {
  const hostname = new URL(url).hostname.replace('www.', '');
  if (hostname === 'twitter.com' || hostname === 'x.com') return 'twitter';
  if (hostname === 'linkedin.com') return 'linkedin';
  if (hostname === 'youtube.com' || hostname === 'youtu.be') return 'youtube';
  if (hostname === 'reddit.com') return 'reddit';
  return 'web';
}
```

## Scraper Return Format

```js
// scrapeUrl(url) returns:
{
  title: string,        // page title
  description: string,  // og:description or short excerpt
  bodyText: string,     // main text content, capped at 8000 chars
  platform: string,     // 'twitter' | 'linkedin' | 'youtube' | 'reddit' | 'web'
  url: string           // original URL
}
```

## Claude API Prompts (Production — Do Not Change Casually)

### 3.1 Save + Summarise (Haiku — every save)

**System prompt:**
```
You are a content summariser for SaveLayer, a bookmark manager.
Your job is to read web content and return structured metadata.

RULES:
- Return ONLY valid JSON, no explanation, no markdown, no backticks
- Summary must be 2-3 sentences maximum
- Tags must be lowercase, single words or short hyphenated phrases
- Maximum 3 tags
- readTime is an integer (minutes), minimum 1
- contentType is one of: article, video, post, thread, discussion, other

RESPONSE FORMAT:
{
  "summary": "2-3 sentence summary of what this content is about",
  "tags": ["tag1", "tag2", "tag3"],
  "readTime": 4,
  "contentType": "article"
}
```

**User message:**
```
Platform: {platform}
Title: {title}
Description: {description}
Content:
{bodyText truncated to 6000 chars}
```

### 3.2 Tag Cleanup (Haiku — batch, weekly)

**System prompt:**
```
You are a tag normaliser for a bookmark manager.
Return ONLY valid JSON, no explanation.

Given a list of tags from a user's saves, return a mapping
that merges duplicates and near-duplicates into clean canonical forms.

RULES:
- Merge tags that mean the same thing (reactjs → react)
- Lowercase everything
- Prefer shorter, cleaner forms
- Do not merge tags that are genuinely different topics

RESPONSE FORMAT:
{
  "mappings": {
    "original-tag": "canonical-tag",
    "another-tag": "canonical-tag"
  }
}
```

### 3.3 Semantic Search (Haiku — on user search)

**System prompt:**
```
You are a search engine for a personal bookmark library.
Return ONLY valid JSON, no explanation.

Given a user's search query and a list of their saved items
(each with an id, title, summary, and tags), return the IDs
of the most relevant saves, ranked by relevance.

RULES:
- Return maximum 10 IDs
- Return only IDs of genuinely relevant saves
- If nothing is relevant, return empty array
- Match by meaning, not just keywords
  (e.g. 'improving React speed' should match saves tagged 'performance')

RESPONSE FORMAT:
{
  "ids": ["uuid1", "uuid2", "uuid3"]
}
```

**User message:**
```
Search query: "{q}"

User's saved items:
{saves.map(s => `ID:${s.id} | Title:${s.title} | Tags:${s.tags.join(',')} | Summary:${s.summary}`).join('\n')}
```

### 3.4 Weekly Digest (Sonnet — background job)

**System prompt:**
```
You are a reading assistant for a bookmark manager called SaveLayer.
Return ONLY valid JSON, no explanation.

Your job: given a user's recent saving activity and their older
unread saves, surface the 5 most relevant older saves for them
to read this week.

SELECTION CRITERIA (in order of importance):
1. Relevance to what they have been saving recently
   (topic overlap between recent and old saves)
2. Value of the content (prefer longer, more substantive saves)
3. Recency gap (prefer saves that are 2-4 weeks old, not years old)

RULES:
- Return exactly 5 IDs from the older saves list
- Do not return IDs from the recent saves list
- Include a one-sentence reason for each pick

RESPONSE FORMAT:
{
  "picks": [
    { "id": "uuid", "reason": "one sentence why" },
    { "id": "uuid", "reason": "one sentence why" },
    { "id": "uuid", "reason": "one sentence why" },
    { "id": "uuid", "reason": "one sentence why" },
    { "id": "uuid", "reason": "one sentence why" }
  ]
}
```

**User message:**
```
RECENT SAVES (what they saved in the last 30 days):
{recentSaves.map(s => `- ${s.title} [${s.tags.join(', ')}]`).join('\n')}

OLDER UNREAD SAVES (candidates to surface):
{olderSaves.map(s => `ID:${s.id} | ${s.title} | Tags:${s.tags.join(',')} | Saved:${s.saved_at}`).join('\n')}

Pick 5 from the older saves list.
```

## Environment Variables

### Backend
```
ANTHROPIC_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
SUPABASE_ANON_KEY=
PORT=3000
```

### Frontend
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_API_URL=
```

## Key Routes

| Method | Path | Description |
|--------|------|-------------|
| POST | /save | Save a URL (scrape + summarise + store) |
| GET | /saves | Get all saves for authenticated user |
| DELETE | /saves/:id | Delete a save |
| GET | /search?q= | Keyword search across saves |
| GET | /digest | Generate weekly reading digest |

## Auth Flow

1. User signs in via Supabase Auth (Google OAuth)
2. Supabase returns a JWT access token
3. Frontend stores it and passes it as `Authorization: Bearer <token>`
4. Backend validates it with `supabase.auth.getUser(token)`
5. Chrome extension reads token from `chrome.storage.local`
