const express = require('express');
const router = express.Router();
const { generateStudyPlan, generateStudyRecommendations } = require('../lib/gemini');

/**
 * POST /api/planner/generate
 * Body: {
 *   subjects: string | string[],
 *   topics: string | string[],
 *   examDate?: string,
 *   hoursPerDay?: number,
 *   studyDays?: string | string[],
 *   knowledgeLevel?: string,
 *   weakTopics?: string | string[]
 * }
 * Returns: { plan: Object }
 */
router.post('/generate', async (req, res) => {
  try {
    const {
      subjects,
      topics,
      examDate,
      hoursPerDay = 2,
      studyDays = 'Monday to Friday',
      knowledgeLevel = 'Intermediate',
      weakTopics = ''
    } = req.body;

    if (!subjects) {
      return res.status(400).json({ error: 'At least one subject is required' });
    }

    if (!topics) {
      return res.status(400).json({ error: 'Topics to study are required' });
    }

    const plan = await generateStudyPlan({
      subjects,
      topics,
      examDate: examDate || 'In 2 weeks',
      hoursPerDay: Math.max(1, Math.min(12, Number(hoursPerDay) || 2)),
      studyDays,
      knowledgeLevel,
      weakTopics
    });

    res.json({ plan });
  } catch (error) {
    console.error('[Planner Generate Error]:', error.message || error);
    res.status(500).json({ error: error.message || 'Failed to generate study plan' });
  }
});

/**
 * POST /api/planner/recommendations
 * Body: {
 *   subjects?: string[],
 *   streak?: number,
 *   completedTasksCount?: number,
 *   totalTasksCount?: number,
 *   weakTopics?: string[]
 * }
 * Returns: { recommendations: Object }
 */
router.post('/recommendations', async (req, res) => {
  try {
    const studentContext = req.body || {};
    const result = await generateStudyRecommendations(studentContext);
    res.json(result);
  } catch (error) {
    console.error('[Planner Recommendations Error]:', error.message || error);
    res.status(500).json({ error: error.message || 'Failed to generate recommendations' });
  }
});

module.exports = router;
