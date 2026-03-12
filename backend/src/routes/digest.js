const express = require('express');
const router = express.Router();
const { getRecentSaves } = require('../services/supabase');
const { generateDigest } = require('../services/claude');

// GET /digest
router.get('/', async (req, res, next) => {
  try {
    const saves = await getRecentSaves(req.user.id, 7);

    if (saves.length === 0) {
      return res.json({
        success: true,
        data: { digest: 'No saves in the past week. Start saving content to get your weekly digest!' },
      });
    }

    const digest = await generateDigest(saves);
    res.json({ success: true, data: { digest, saveCount: saves.length } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
