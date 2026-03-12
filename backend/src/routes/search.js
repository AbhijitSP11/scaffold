const express = require('express');
const router = express.Router();
const { getSavesByUser, searchSaves } = require('../services/supabase');
const { semanticSearch } = require('../services/claude');

// GET /search?q=<query>&mode=keyword|semantic
router.get('/', async (req, res, next) => {
  try {
    const { q, mode = 'keyword' } = req.query;

    if (!q || typeof q !== 'string' || q.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'Query parameter q is required' });
    }

    const query = q.trim();

    if (mode === 'semantic') {
      const allSaves = await getSavesByUser(req.user.id);
      if (allSaves.length === 0) {
        return res.json({ success: true, data: [] });
      }
      const relevantIds = await semanticSearch(query, allSaves);
      const idSet = new Set(relevantIds);
      const results = allSaves.filter((s) => idSet.has(s.id));
      return res.json({ success: true, data: results });
    }

    const results = await searchSaves(req.user.id, query);
    res.json({ success: true, data: results });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
