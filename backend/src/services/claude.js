const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Section 3.1 — Save + Summarise (runs on every save)
const SUMMARISE_SYSTEM_PROMPT = `You are a content summariser for SaveLayer, a bookmark manager.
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
}`;

// Section 3.3 — Semantic Search (runs on user search)
const SEMANTIC_SEARCH_SYSTEM_PROMPT = `You are a search engine for a personal bookmark library.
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
}`;

// Section 3.4 — Weekly Digest (background job)
const DIGEST_SYSTEM_PROMPT = `You are a reading assistant for a bookmark manager called SaveLayer.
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
}`;

async function summariseContent({ title, description, bodyText, platform, url }) {
  const userMessage = `Platform: ${platform}
Title: ${title}
Description: ${description}
Content:
${(bodyText || '').substring(0, 6000)}`;

  try {
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      system: [
        {
          type: 'text',
          text: SUMMARISE_SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [{ role: 'user', content: userMessage }],
    });

    const text = response.content[0].text.trim();
    const parsed = JSON.parse(text);
    return {
      summary: parsed.summary || title,
      tags: parsed.tags || [],
      readTime: parsed.readTime || 1,
      contentType: parsed.contentType || 'article',
    };
  } catch (err) {
    console.error('[claude] summariseContent failed:', err.message);
    return { summary: title, tags: [], readTime: 0, contentType: 'article' };
  }
}

async function generateDigest(recentSaves, olderSaves) {
  const recentList = recentSaves
    .map((s) => `- ${s.title} [${(s.tags || []).join(', ')}]`)
    .join('\n');

  const olderList = olderSaves
    .map(
      (s) =>
        `ID:${s.id} | ${s.title} | Tags:${(s.tags || []).join(',')} | Saved:${s.saved_at}`
    )
    .join('\n');

  const userMessage = `RECENT SAVES (what they saved in the last 30 days):
${recentList}

OLDER UNREAD SAVES (candidates to surface):
${olderList}

Pick 5 from the older saves list.`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: DIGEST_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  const text = response.content[0].text.trim();
  return JSON.parse(text);
}

async function semanticSearch(query, saves) {
  // Only send last 200 saves sorted by saved_at desc
  const savesContext = saves
    .slice(0, 200)
    .map(
      (s) =>
        `ID:${s.id} | Title:${s.title} | Tags:${(s.tags || []).join(',')} | Summary:${s.summary}`
    )
    .join('\n');

  const userMessage = `Search query: "${query}"

User's saved items:
${savesContext}`;

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 256,
    system: [
      {
        type: 'text',
        text: SEMANTIC_SEARCH_SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [{ role: 'user', content: userMessage }],
  });

  const text = response.content[0].text.trim();
  const parsed = JSON.parse(text);
  return parsed.ids || [];
}

module.exports = { summariseContent, generateDigest, semanticSearch };
