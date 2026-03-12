const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SUMMARISE_SYSTEM_PROMPT = `You are SaveLayer, an AI assistant that analyses web content and returns structured metadata.

Always respond with valid JSON in this exact format:
{
  "summary": "2-3 sentence summary of the content",
  "tags": ["tag1", "tag2", "tag3"],
  "readTime": <estimated minutes as integer>
}

Rules:
- summary: 2-3 concise sentences capturing the main idea
- tags: 3-6 lowercase single-word or hyphenated tags (topic, domain, type)
- readTime: integer, estimate based on content length (avg 200 words/min)`;

const DIGEST_SYSTEM_PROMPT = `You are SaveLayer's digest writer. Given a list of saved items from the past week, write an engaging weekly digest in markdown.

Structure:
- Brief intro paragraph
- Group saves by topic/theme (use ## headers)
- 1-2 sentence highlight per save with the title as a markdown link
- Closing paragraph with a pattern or insight from the week's saves`;

async function summariseContent({ title, content, platform }) {
  const userMessage = `Platform: ${platform}
Title: ${title}
Content: ${content.substring(0, 3000)}`;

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
  return JSON.parse(text);
}

async function generateDigest(saves) {
  const savesList = saves
    .map(
      (s, i) =>
        `${i + 1}. [${s.title}](${s.url}) — ${s.summary} (tags: ${(s.tags || []).join(', ')})`
    )
    .join('\n');

  const userMessage = `Here are the saves from the past week:\n\n${savesList}`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: DIGEST_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  return response.content[0].text.trim();
}

async function semanticSearch(query, saves) {
  const savesContext = saves
    .map((s) => `ID:${s.id} | ${s.title} | ${s.summary} | tags:${(s.tags || []).join(',')}`)
    .join('\n');

  const userMessage = `Query: "${query}"

Saves:
${savesContext}

Return a JSON array of save IDs most relevant to the query, ordered by relevance. Example: ["id1","id2","id3"]`;

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 256,
    system: [
      {
        type: 'text',
        text: 'You are a semantic search assistant. Given a query and list of saved items, return a JSON array of the most relevant save IDs ordered by relevance. Only return the JSON array, nothing else.',
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [{ role: 'user', content: userMessage }],
  });

  const text = response.content[0].text.trim();
  return JSON.parse(text);
}

module.exports = { summariseContent, generateDigest, semanticSearch };
