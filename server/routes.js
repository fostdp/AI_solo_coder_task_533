const express = require('express');
const router = express.Router();
const db = require('./db');

router.post('/simulations', async (req, res) => {
  try {
    const { sequence, ph, temperature } = req.body;
    if (!sequence || ph === undefined || temperature === undefined) {
      return res.status(400).json({ error: '缺少必要参数' });
    }
    const result = await db.createSimulation(sequence, ph, temperature);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/simulations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { score, energy, steps } = req.body;
    const result = await db.updateSimulation(id, score, energy, steps);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/simulations', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const simulations = await db.getSimulations(limit);
    res.json(simulations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/simulations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const simulation = await db.getSimulation(id);
    if (!simulation) {
      return res.status(404).json({ error: '记录不存在' });
    }
    res.json(simulation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
