import Question from '../models/Question.js';
import RevisionHistory from '../models/RevisionHistory.js';

export async function topicAnalytics(req, res) {
  const now = new Date();
  const timezone = req.user.preferences.timezone || 'UTC';
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const [questions, history] = await Promise.all([
    Question.find({ owner: req.user.id }).select('topics difficulty nextReviewAt'),
    RevisionHistory.find({ owner: req.user.id }).select('question outcome')
  ]);
  const byQuestion = new Map();
  for (const review of history) {
    const key = String(review.question);
    const current = byQuestion.get(key) || { easy: 0, hint: 0, failed: 0 };
    current[review.outcome] += 1;
    byQuestion.set(key, current);
  }

  const topics = new Map();
  for (const question of questions) {
    for (const name of question.topics) {
      const current = topics.get(name) || { topic: name, solved: 0, pending: 0, reviews: 0, score: 0, easy: 0 };
      current.solved += 1;
      if (question.nextReviewAt <= now) current.pending += 1;
      const result = byQuestion.get(String(question._id));
      if (result) {
        current.reviews += result.easy + result.hint + result.failed;
        current.easy += result.easy;
        current.score += result.easy + result.hint * 0.5;
      }
      topics.set(name, current);
    }
  }

  const result = [...topics.values()].map((item) => ({
    ...item,
    successRate: item.reviews ? Math.round((item.score / item.reviews) * 100) : null,
    strength: item.reviews < 3 ? 'building' : item.score / item.reviews < 0.6 ? 'weak' : item.score / item.reviews >= 0.8 ? 'strong' : 'steady'
  })).sort((a, b) => b.solved - a.solved || a.topic.localeCompare(b.topic));
  const monthlyRows = await RevisionHistory.aggregate([
    { $match: { owner: req.user._id, reviewedAt: { $gte: monthStart } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$reviewedAt', timezone } }, count: { $sum: 1 } } }
  ]);
  const monthlyMap = new Map(monthlyRows.map((item) => [item._id, item.count]));
  const monthlyRevisions = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    date.setUTCDate(15);
    return {
      month: new Intl.DateTimeFormat('en', { month: 'short', timeZone: timezone }).format(date),
      revisions: monthlyMap.get(key) || 0
    };
  });
  const successCount = history.filter((review) => review.outcome === 'easy').length;
  const needsHintOrFailed = history.length - successCount;

  res.json({
    topics: result,
    difficulty: ['Easy', 'Medium', 'Hard'].map((difficulty) => ({
      name: difficulty,
      value: questions.filter((question) => question.difficulty === difficulty).length
    })),
    revisionSuccessRate: history.length ? Math.round((successCount / history.length) * 100) : null,
    monthlyRevisions,
    revisionOutcomes: [
      { name: 'Easy', value: successCount },
      { name: 'Hint / retry', value: needsHintOrFailed }
    ]
  });
}
