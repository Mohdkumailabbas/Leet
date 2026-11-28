import Question from '../models/Question.js';
import RevisionHistory from '../models/RevisionHistory.js';

function dayKey(date, timezone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

function dateOffset(date, offset) {
  const value = new Date(date);
  value.setUTCDate(value.getUTCDate() + offset);
  return value;
}

export async function dashboardSummary(req, res) {
  const now = new Date();
  const timezone = req.user.preferences.timezone || 'UTC';
  const startOfWindow = new Date(now.getTime() - 34 * 24 * 60 * 60 * 1000);
  const weekStart = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  const [total, easy, medium, hard, dueCount, revisionsCompleted, due, upcoming, recentSolved, recentRevised, solvedDates, reviewDates] = await Promise.all([
    Question.countDocuments({ owner: req.user.id }),
    Question.countDocuments({ owner: req.user.id, difficulty: 'Easy' }),
    Question.countDocuments({ owner: req.user.id, difficulty: 'Medium' }),
    Question.countDocuments({ owner: req.user.id, difficulty: 'Hard' }),
    Question.countDocuments({ owner: req.user.id, nextReviewAt: { $lte: now } }),
    RevisionHistory.countDocuments({ owner: req.user.id }),
    Question.find({ owner: req.user.id, nextReviewAt: { $lte: now } }).sort({ nextReviewAt: 1 }).limit(6),
    Question.find({ owner: req.user.id, nextReviewAt: { $gt: now, $lte: new Date(now.getTime() + 7 * 86400000) } }).sort({ nextReviewAt: 1 }).limit(5),
    Question.find({ owner: req.user.id }).sort({ firstSolvedAt: -1 }).limit(5).select('title difficulty topics firstSolvedAt'),
    RevisionHistory.find({ owner: req.user.id }).sort({ reviewedAt: -1 }).limit(5).populate('question', 'title difficulty'),
    Question.aggregate([
      { $match: { owner: req.user._id, firstSolvedAt: { $gte: startOfWindow } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$firstSolvedAt', timezone } }, count: { $sum: 1 } } }
    ]),
    RevisionHistory.aggregate([
      { $match: { owner: req.user._id, reviewedAt: { $gte: startOfWindow } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$reviewedAt', timezone } }, count: { $sum: 1 } } }
    ])
  ]);

  const streakKeys = new Set(solvedDates.map((item) => item._id));
  let streak = 0;
  for (let offset = 0; offset < 366; offset += 1) {
    if (streakKeys.has(dayKey(dateOffset(now, -offset), timezone))) streak += 1;
    else if (offset > 0) break;
  }

  const solvesByDay = new Map(solvedDates.map((item) => [item._id, item.count]));
  const reviewsByDay = new Map(reviewDates.map((item) => [item._id, item.count]));
  const activity = Array.from({ length: 14 }, (_, index) => {
    const date = dateOffset(now, index - 13);
    const key = dayKey(date, timezone);
    return { date: key, solved: solvesByDay.get(key) || 0, revisions: reviewsByDay.get(key) || 0 };
  });
  const weeklySolved = [...solvedDates].reduce((sum, item) => item._id >= dayKey(weekStart, timezone) ? sum + item.count : sum, 0);
  const weeklyRevisions = [...reviewDates].reduce((sum, item) => item._id >= dayKey(weekStart, timezone) ? sum + item.count : sum, 0);

  res.json({
    stats: { total, easy, medium, hard, due: dueCount, revisionsCompleted, streak },
    activity,
    weekly: { solved: weeklySolved, revisions: weeklyRevisions },
    due,
    upcoming,
    recentSolved,
    recentRevised
  });
}
