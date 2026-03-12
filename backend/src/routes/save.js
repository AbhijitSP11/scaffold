const express = require('express');
const router = express.Router();
const { scrapeUrl } = require('../services/scraper');
const { summariseContent } = require('../services/claude');
const { insertSave } = require('../services/supabase');

// POST /save
router.post('/', async (req, res, next) => {
  try {
    const { url } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ success: false, error: 'url is required' });
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch {
      return res.status(400).json({ success: false, error: 'Invalid URL' });
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({ success: false, error: 'Only http and https URLs are supported' });
    }

    const scraped = await scrapeUrl(url);

    const aiResult = await summariseContent({
      title: scraped.title,
      content: scraped.content,
      platform: scraped.platform,
    });

    const save = await insertSave(req.user.id, {
      url,
      title: scraped.title,
      summary: aiResult.summary,
      tags: aiResult.tags,
      platform: scraped.platform,
      contentSnapshot: scraped.content.substring(0, 10000),
      readTime: aiResult.readTime,
    });

    res.status(201).json({ success: true, data: save });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
