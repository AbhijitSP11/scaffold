const axios = require('axios');
const cheerio = require('cheerio');

function detectPlatform(url) {
  const hostname = new URL(url).hostname.replace('www.', '');
  if (hostname === 'twitter.com' || hostname === 'x.com') return 'twitter';
  if (hostname === 'linkedin.com') return 'linkedin';
  if (hostname === 'youtube.com' || hostname === 'youtu.be') return 'youtube';
  if (hostname === 'reddit.com') return 'reddit';
  return 'web';
}

async function scrapeTwitter(url) {
  const oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}`;
  const { data } = await axios.get(oembedUrl, { timeout: 10000 });
  const $ = cheerio.load(data.html || '');
  const text = $.text().trim();
  return {
    title: data.author_name ? `Tweet by @${data.author_name}` : 'Tweet',
    content: text || data.html,
  };
}

async function scrapeYouTube(url) {
  const { data: html } = await axios.get(url, {
    timeout: 10000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SaveLayer/1.0)' },
  });
  const $ = cheerio.load(html);
  const title = $('meta[property="og:title"]').attr('content') || $('title').text();
  const description = $('meta[property="og:description"]').attr('content') || '';
  return { title: title.trim(), content: description.trim() };
}

async function scrapeReddit(url) {
  const jsonUrl = url.replace(/\/$/, '') + '.json';
  const { data } = await axios.get(jsonUrl, {
    timeout: 10000,
    headers: { 'User-Agent': 'SaveLayer/1.0' },
  });
  const post = data[0]?.data?.children?.[0]?.data;
  if (!post) throw new Error('Could not parse Reddit post');
  const title = post.title || '';
  const selftext = post.selftext || post.url || '';
  return { title, content: selftext };
}

async function scrapeLinkedIn(url) {
  const { data: html } = await axios.get(url, {
    timeout: 15000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SaveLayer/1.0)' },
  });
  const $ = cheerio.load(html);
  const title = $('meta[property="og:title"]').attr('content') || $('title').text();
  const description = $('meta[property="og:description"]').attr('content') || '';
  const articleBody = $('article, .article-body, .post-content').text().trim();
  return {
    title: title.trim(),
    content: articleBody || description.trim(),
  };
}

async function scrapeWeb(url) {
  const { data: html } = await axios.get(url, {
    timeout: 15000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SaveLayer/1.0)' },
  });
  const $ = cheerio.load(html);

  $('script, style, nav, footer, header, aside').remove();

  const title = $('meta[property="og:title"]').attr('content') || $('title').text().trim();
  const content =
    $('article').text().trim() ||
    $('main').text().trim() ||
    $('.post-content').text().trim() ||
    $('body').text().trim();

  return {
    title: title.trim(),
    content: content.replace(/\s+/g, ' ').substring(0, 5000),
  };
}

async function scrapeUrl(url) {
  const platform = detectPlatform(url);

  switch (platform) {
    case 'twitter':
      return { platform, ...(await scrapeTwitter(url)) };
    case 'youtube':
      return { platform, ...(await scrapeYouTube(url)) };
    case 'reddit':
      return { platform, ...(await scrapeReddit(url)) };
    case 'linkedin':
      return { platform, ...(await scrapeLinkedIn(url)) };
    default:
      return { platform, ...(await scrapeWeb(url)) };
  }
}

module.exports = { scrapeUrl, detectPlatform };
