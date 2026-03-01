// backend/routes/debug.js
const express = require('express');
const router = express.Router();

router.post('/log', (req, res) => {
  console.log('?? Frontend Debug Log:', JSON.stringify(req.body, null, 2));
  res.json({ success: true });
});

module.exports = router;