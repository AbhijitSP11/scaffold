# SaveLayer — Project Context for Claude Code

## What We Are Building
SaveLayer is a bookmark manager that lets users save content from
any platform (X/Twitter, LinkedIn, YouTube, Reddit, articles) via
a Chrome extension. Claude AI auto-tags and summarises every save.
Users access their library via a React web app.

The product exists because X, LinkedIn, and YouTube are paywalling
basic organisation features. SaveLayer is permanently free for core
saves. Paid tier (Rs 199/mo) unlocks AI features.

## Tech Stack
- Backend:   Node.js + Express (REST API)
- Frontend:  React + Tailwind CSS (Vite)
- Database:  Supabase (Postgres + Auth)
- AI:        Anthropic Claude API (claude-haiku-4-5)
- Extension: Chrome Manifest V3
- Hosting:   Railway (backend), Vercel (frontend)
- Payments:  Razorpay

## Project Structure
SaveLayer/
  backend/
    src/
      routes/     → Express route handlers
      services/   → Business logic (scraper, claude, supabase)
      middleware/ → Auth, error handling
    index.js      → Entry point
  extension/
    manifest.json
    popup/
    background/
    content/
  frontend/
    src/
      components/
      pages/
      lib/

## API Routes (Backend)
POST   /save          → Scrape + summarise + store a URL
GET    /saves         → Return all saves for a user
DELETE /saves/:id     → Delete a save
GET    /search?q=     → Search saves by keyword or semantic
GET    /digest        → Generate weekly digest for a user

## Supabase Schema
Table: saves
  id            uuid primary key
  user_id       uuid references auth.users
  url           text not null
  title         text
  summary       text          -- Claude-generated 2-3 line summary
  tags          text[]        -- Claude-generated tags array
  platform      text          -- 'twitter'|'linkedin'|'youtube'|'reddit'|'web'
  content_snapshot  text      -- Archived raw text of the page
  read_time     integer       -- Estimated minutes to read
  saved_at      timestamptz default now()
  is_read       boolean default false

## Claude API Usage
Model:         claude-haiku-4-5 (saves + search)
Model:         claude-sonnet-4-6 (weekly digest only)
Caching:       cache_control on system prompt (saves ~40% cost)
Response type: Always JSON — parse with JSON.parse()
Cost target:   < Rs 0.05 per save

## Platform Detection Logic
twitter.com, x.com   → platform = 'twitter'
linkedin.com         → platform = 'linkedin'
youtube.com          → platform = 'youtube'
reddit.com           → platform = 'reddit'
everything else      → platform = 'web'

## Content Scraping Strategy
twitter/x.com      → Use Twitter oEmbed API (no auth needed)
youtube.com        → Extract from page title + og:description meta tag
linkedin.com       → og:description + article body (Puppeteer)
reddit.com         → Reddit JSON API: url + .json suffix
web articles       → Cheerio: article, main, .post-content selectors

## Coding Conventions
- Use async/await everywhere, no .then() chains
- All errors go through centralized error handler middleware
- Validate user input before any DB or API call
- Never log API keys or user content
- Return consistent JSON: { success: bool, data: {}, error: '' }
- Use environment variables for all secrets

## Environment Variables Required
ANTHROPIC_API_KEY
SUPABASE_URL
SUPABASE_SERVICE_KEY
SUPABASE_ANON_KEY
PORT (default 3000)

## Current Build Status
[ ] Backend scaffolded
[ ] /save route working
[ ] Claude API integration
[ ] Chrome extension
[ ] Frontend React app
[ ] Supabase auth
[ ] Search
[ ] Weekly digest

## Known Decisions Made
- Haiku for speed + cost on every save (not Sonnet)
- Cheerio first, Puppeteer fallback for JS-heavy pages
- Content snapshot stored as plain text (not HTML)
- Tags stored as Postgres array, not separate table
- Free tier: unlimited saves. Paid tier: AI features only
