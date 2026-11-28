import nodemailer from 'nodemailer';

export function createMailer() {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASSWORD, EMAIL_FROM } = process.env;
  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASSWORD) return null;
  return nodemailer.createTransport({
    host: EMAIL_HOST,
    port: Number(EMAIL_PORT || 587),
    secure: Number(EMAIL_PORT || 587) === 465,
    auth: { user: EMAIL_USER, pass: EMAIL_PASSWORD }
  });
}

export async function sendRevisionDigest(mailer, email, questions) {
  const lines = questions.map((question) => `- ${question.title} (${question.difficulty})`).join('\n');
  await mailer.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: `CodeRecall: ${questions.length} question${questions.length === 1 ? '' : 's'} due today`,
    text: `Your revision queue is ready:\n\n${lines}\n\nOpen CodeRecall to record your review.`
  });
}
