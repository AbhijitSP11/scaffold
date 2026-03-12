const axios = require('axios');
const cheerio = require('cheerio');

const BODY_TEXT_CAP = 8000;

function detectPlatform(url) {
  const hostname = new URL(url).hostname.replace('www.', '');
  if (hostname === 'twitter.com' || hostname === 'x.com') return 'twitter';
  if (hostname === 'linkedin.com') return 'linkedin';
  if (hostname === 'youtube.com' || hostname === 'youtu.be') return 'youtube';
  if (hostname === 'reddit.com') return 'reddit';
  return 'web';
}

async function scrapeTwitter(url) {
  const { data: html } = await axios.get(url, {
    timeout: 10000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SaveLayer/1.0)' },
  });
  const $ = cheerio.load(html);
  const title = $('meta[property="og:title"]').attr('content') || $('title').text().trim();
  const description = $('meta[property="og:description"]').attr('content') || '';
  return { title: title.trim(), description: description.trim(), bodyText: '' };
}

async function scrapeLinkedIn(url) {
  const { data: html } = await axios.get(url, {
    timeout: 15000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SaveLayer/1.0)' },
  });
  const $ = cheerio.load(html);
  const title = $('meta[property="og:title"]').attr('content') || $('title').text().trim();
  const description = $('meta[property="og:description"]').attr('content') || '';
  return { title: title.trim(), description: description.trim(), bodyText: '' };
}

async function scrapeYouTube(url) {
  const { data: html } = await axios.get(url, {
    timeout: 10000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SaveLayer/1.0)' },
  });
  const $ = cheerio.load(html);
  const title = $('meta[property="og:title"]').attr('content') || $('title').text().trim();
  const description = $('meta[property="og:description"]').attr('content') || '';
  const channel =
    $('meta[name="twitter:creator"]').attr('content') ||
    $('link[itemprop="name"]').attr('content') ||
    '';
  const bodyText = channel ? `Channel: ${channel}` : '';
  return { title: title.trim(), description: description.trim(), bodyText };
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
  const description = `r/${post.subreddit || ''}`;
  const bodyText = (post.selftext || '').substring(0, BODY_TEXT_CAP);
  return { title, description, bodyText };
}

async function scrapeWeb(url) {
  const { data: html } = await axios.get(url, {
    timeout: 15000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SaveLayer/1.0)' },
  });
  const $ = cheerio.load(html);

  const title =
    $('meta[property="og:title"]').attr('content') ||
    $('title').text().trim() ||
    '';
  const description = $('meta[property="og:description"]').attr('content') || '';

  $('script, style, nav, footer, header, aside').remove();

  const bodyText = (
    $('article').text().trim() ||
    $('main').text().trim() ||
    $('.post-content').text().trim() ||
    $('.entry-content').text().trim() ||
    $('body').text().trim()
  )
    .replace(/\s+/g, ' ')
    .substring(0, BODY_TEXT_CAP);

  return { title: title.trim(), description: description.trim(), bodyText };
}

async function scrapeUrl(url) {
  const platform = detectPlatform(url);
  let result;

  switch (platform) {
    case 'twitter':
      result = await scrapeTwitter(url);
      break;
    case 'linkedin':
      result = await scrapeLinkedIn(url);
      break;
    case 'youtube':
      result = await scrapeYouTube(url);
      break;
    case 'reddit':
      result = await scrapeReddit(url);
      break;
    default:
      result = await scrapeWeb(url);
  }

  return { ...result, platform, url };
}

module.exports = { scrapeUrl, detectPlatform };
