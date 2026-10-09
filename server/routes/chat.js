const express = require('express');
const router = express.Router();
const { generateChat } = require('../lib/gemini');
const { getSystemPromptForMode } = require('../prompts/system');

/**
 * POST /api/chat
 * Body: { message: string, mode?: string }
 * Returns: { response: string }
 */
router.post('/', async (req, res) => {
  try {
    const { message, mode = 'default' } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required and must be a non-empty string' });
    }

    const systemPrompt = getSystemPromptForMode(mode);
    const response = await generateChat(message.trim(), systemPrompt);
    res.json({ response });
  } catch (error) {
    console.error('[Chat Route Error]:', error.message || error);
    res.status(500).json({ error: error.message || 'Failed to generate response' });
  }
});

module.exports = router;
