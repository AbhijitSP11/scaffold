const express = require('express');
const router = express.Router();
const { getSavesByUser, deleteSave } = require('../services/supabase');

// GET /saves
router.get('/', async (req, res, next) => {
  try {
    const saves = await getSavesByUser(req.user.id);
    res.json({ success: true, data: saves });
  } catch (err) {
    next(err);
  }
});

// DELETE /saves/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ success: false, error: 'Save ID is required' });
    }

    await deleteSave(id, req.user.id);
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
