const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const { mean } = require('../utils/stats');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../../data/items.json');

// memory cache
let cachedStats = null;
let cachedMtimeMs = null;

async function computeStatsFromFile() {
  const raw = await fs.readFile(DATA_PATH, 'utf8');
  const items = JSON.parse(raw);
  const prices = items.map(i => i.price || 0);
  return {
    total: items.length,
    averagePrice: prices.length ? mean(prices) : 0
  };
}

// GET /api/stats
router.get('/', async (req, res, next) => {
  try {
    const stat = await fs.stat(DATA_PATH);
    const currentMtimeMs = stat.mtimeMs;

    if (cachedStats && cachedMtimeMs === currentMtimeMs) {
      return res.json(cachedStats);
    }

    const stats = await computeStatsFromFile();
    cachedStats = stats;
    cachedMtimeMs = currentMtimeMs;
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

module.exports = router;