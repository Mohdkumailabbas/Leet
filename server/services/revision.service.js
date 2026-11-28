export function calculateNextInterval(outcome, intervalDays, scheduleStage, intervals) {
  const firstInterval = intervals[0] || 1;
  if (outcome === 'failed') {
    return { intervalAfter: firstInterval, stageAfter: 0 };
  }
  if (outcome === 'hint') {
    return { intervalAfter: Math.max(1, Math.ceil(intervalDays * 1.2)), stageAfter: scheduleStage };
  }
  if (scheduleStage < intervals.length - 1) {
    const stageAfter = scheduleStage + 1;
    return { intervalAfter: intervals[stageAfter], stageAfter };
  }
  return { intervalAfter: Math.max(intervalDays + 1, Math.ceil(intervalDays * 1.5)), stageAfter: scheduleStage };
}
