const express = require('express');
const router = express.Router();
const { scrapeUrl } = require('../services/scraper');
const { summariseContent } = require('../services/claude');
const { insertSave } = require('../services/supabase');

// POST /save
router.post('/', async (req, res, next) => {
  try {
    const { url, title: clientTitle } = req.body;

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
      return res
        .status(400)
        .json({ success: false, error: 'Only http and https URLs are supported' });
    }

    // Step 1: Scrape — failure is non-fatal
    let scraped;
    try {
      scraped = await scrapeUrl(url);
    } catch (scrapeErr) {
      console.error('[save] scraping failed, saving URL with title only:', scrapeErr.message);
      scraped = {
        title: clientTitle || url,
        description: '',
        bodyText: '',
        platform: 'web',
        url,
      };
    }

    // Step 2: Claude summarise — failure is non-fatal (claude.js handles its own fallback)
    const aiResult = await summariseContent({
      title: scraped.title,
      description: scraped.description,
      bodyText: scraped.bodyText,
      platform: scraped.platform,
      url,
    });

    // Step 3: Persist to Supabase
    const save = await insertSave(req.user.id, {
      url,
      title: scraped.title,
      summary: aiResult.summary,
      tags: aiResult.tags,
      platform: scraped.platform,
      contentSnapshot: scraped.bodyText ? scraped.bodyText.substring(0, 10000) : '',
      readTime: aiResult.readTime,
    });

    res.status(201).json({ success: true, data: save });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
