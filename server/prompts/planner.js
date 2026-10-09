// Prompts and schemas for AI Study Planner and Recommendations

const STUDY_PLANNER_SYSTEM_PROMPT = `
You are an elite academic advisor and personalized study planner.
Your goal is to generate structured, realistic, and highly actionable study plans tailored to a student's exact constraints:
- Subjects & Topics to cover
- Upcoming exam date/deadline
- Available study hours per day
- Preferred study days (e.g. Monday-Friday, Weekends, Everyday)
- Current knowledge level (Beginner, Intermediate, Advanced)
- Weak topics that require extra focus, reinforcement, and active recall

Guidelines:
1. Distribute topics logically: start with foundations or high-priority/weak areas.
2. Build in spaced repetition and revision requirements before the exam date.
3. Keep daily tasks realistic within the student's available daily hours.
4. Assign appropriate priorities ('high', 'medium', 'low') based on topic difficulty and weak topics.
5. Provide actionable study activities (e.g., 'Concept mapping', 'Problem set practice', 'Active recall flashcards', 'Summary notes & past paper review').
6. Always return clean, strictly valid JSON conforming to the required schema.
`;

const STUDY_PLAN_SCHEMA = {
  type: 'object',
  properties: {
    planTitle: { type: 'string' },
    overview: { type: 'string' },
    totalDays: { type: 'number' },
    estimatedTotalHours: { type: 'number' },
    schedule: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          dayNumber: { type: 'number' },
          date: { type: 'string' },
          dayOfWeek: { type: 'string' },
          dailyFocus: { type: 'string' },
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                subject: { type: 'string' },
                topic: { type: 'string' },
                estimatedDuration: { type: 'string' },
                durationMinutes: { type: 'number' },
                priority: { type: 'string', enum: ['high', 'medium', 'low'] },
                studyActivity: { type: 'string' },
                revisionRequirement: { type: 'string' }
              },
              required: [
                'id',
                'subject',
                'topic',
                'estimatedDuration',
                'durationMinutes',
                'priority',
                'studyActivity',
                'revisionRequirement'
              ]
            }
          }
        },
        required: ['dayNumber', 'date', 'dayOfWeek', 'dailyFocus', 'tasks']
      }
    }
  },
  required: ['planTitle', 'overview', 'totalDays', 'estimatedTotalHours', 'schedule']
};

const RECOMMENDATION_SYSTEM_PROMPT = `
You are an adaptive AI learning coach.
Given a student's current study metrics, subjects, streak, and identified weak topics, provide 3 to 4 hyper-targeted, encouraging, and actionable study recommendations.
Focus on closing knowledge gaps, maintaining consistency, and balancing active recall with rest.
Always return clean, strictly valid JSON matching the schema.
`;

const RECOMMENDATION_SCHEMA = {
  type: 'object',
  properties: {
    statusSummary: { type: 'string' },
    motivationQuote: { type: 'string' },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          actionType: { type: 'string', enum: ['quiz', 'focus', 'review', 'chat'] },
          subject: { type: 'string' },
          urgency: { type: 'string', enum: ['high', 'medium', 'low'] }
        },
        required: ['id', 'title', 'description', 'actionType', 'subject', 'urgency']
      }
    }
  },
  required: ['statusSummary', 'motivationQuote', 'recommendations']
};

module.exports = {
  STUDY_PLANNER_SYSTEM_PROMPT,
  STUDY_PLAN_SCHEMA,
  RECOMMENDATION_SYSTEM_PROMPT,
  RECOMMENDATION_SCHEMA
};
