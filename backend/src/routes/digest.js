const express = require('express');
const router = express.Router();
const { getRecentDigestSaves, getOlderUnreadSaves, getSavesByIds } = require('../services/supabase');
const { generateDigest } = require('../services/claude');

// GET /digest
// Called by a scheduled cron job weekly, or manually for testing.
router.get('/', async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Step 1: Fetch 50 most recent saves from last 30 days
    const recentSaves = await getRecentDigestSaves(userId);

    // Step 2: Fetch 100 oldest unread saves older than 14 days
    const olderSaves = await getOlderUnreadSaves(userId);

    if (olderSaves.length === 0) {
      return res.json({
        success: true,
        data: {
          digest: [],
          generatedAt: new Date().toISOString(),
          message: 'Not enough older saves yet. Keep saving content!',
        },
      });
    }

    // Step 3: Call Claude Sonnet with digest prompt (Section 3.4)
    const claudeResponse = await generateDigest(recentSaves, olderSaves);

    // Step 4: Parse the 5 recommended save IDs
    const picks = claudeResponse.picks || [];
    const pickedIds = picks.map((p) => p.id);

    // Step 5: Fetch full save records for the 5 picks
    const fullSaves = await getSavesByIds(pickedIds, userId);

    // Preserve pick order and attach Claude's reason to each save
    const digestSaves = pickedIds
      .map((id) => {
        const save = fullSaves.find((s) => s.id === id);
        const pick = picks.find((p) => p.id === id);
        if (!save) return null;
        return { ...save, reason: pick?.reason || '' };
      })
      .filter(Boolean);

    res.json({
      success: true,
      data: {
        digest: digestSaves,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
