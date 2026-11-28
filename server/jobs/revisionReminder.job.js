import cron from 'node-cron';
import User from '../models/User.js';
import Question from '../models/Question.js';
import Notification from '../models/Notification.js';
import { createMailer, sendRevisionDigest } from '../services/email.service.js';

function localDateKey(date, timezone) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

export function startRevisionReminderJob() {
  const mailer = createMailer();
  if (!mailer) console.warn('Revision email reminders are disabled: configure EMAIL_HOST, EMAIL_USER, and EMAIL_PASSWORD.');

  cron.schedule('0 * * * *', async () => {
    if (!mailer) return;
    const now = new Date();
    try {
      const users = await User.find({ 'preferences.remindersEnabled': true });
      for (const user of users) {
        try {
          const timezone = user.preferences.timezone || 'UTC';
          const hour = Number(new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            hour: '2-digit',
            hourCycle: 'h23'
          }).format(now));
          if (hour !== 9) continue;

          const questions = await Question.find({ owner: user.id, nextReviewAt: { $lte: now } })
            .sort({ nextReviewAt: 1 }).limit(50).select('title difficulty');
          if (!questions.length) continue;

          const dedupeKey = `revision-digest:${localDateKey(now, timezone)}`;
          let notification = await Notification.findOne({ owner: user.id, dedupeKey });
          if (notification?.status === 'sent') continue;
          if (!notification) {
            try {
              notification = await Notification.create({
                owner: user.id,
                dedupeKey,
                type: 'revision-digest',
                questionIds: questions.map((question) => question.id)
              });
            } catch (error) {
              if (error.code === 11000) continue;
              throw error;
            }
          } else {
            notification.status = 'pending';
            notification.error = '';
            notification.questionIds = questions.map((question) => question.id);
            await notification.save();
          }

          await sendRevisionDigest(mailer, user.preferences.reminderEmail || user.email, questions);
          notification.status = 'sent';
          notification.sentAt = new Date();
          notification.error = '';
          await notification.save();
        } catch (error) {
          console.error(`Revision reminder failed for user ${user.id}:`, error);
          try {
            await Notification.updateOne(
              { owner: user.id, dedupeKey: `revision-digest:${localDateKey(now, user.preferences.timezone || 'UTC')}` },
              { $set: { status: 'failed', error: String(error.message).slice(0, 500) } }
            );
          } catch (recordError) {
            console.error(`Unable to record reminder failure for user ${user.id}:`, recordError);
          }
        }
      }
    } catch (error) {
      console.error('Unable to run revision reminder job:', error);
    }
  });
}
