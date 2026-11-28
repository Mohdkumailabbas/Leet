import './config/loadEnv.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { connectDatabase } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';
import { originGuard } from './middleware/originGuard.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import questionRoutes from './routes/question.routes.js';
import revisionRoutes from './routes/revision.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import leetcodeRoutes from './routes/leetcode.routes.js';
import { startRevisionReminderJob } from './jobs/revisionReminder.job.js';

const app = express();
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(helmet());
app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(originGuard);

app.get('/api/v1/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/questions', questionRoutes);
app.use('/api/v1/revisions', revisionRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/integrations/leetcode', leetcodeRoutes);
app.use((_req, _res, next) => {
  const error = new Error('Route not found.');
  error.statusCode = 404;
  error.code = 'NOT_FOUND';
  next(error);
});
app.use(errorHandler);

const port = Number(process.env.PORT || 5000);
connectDatabase()
  .then(() => {
    app.listen(port, () => console.log(`CodeRecall API listening on port ${port}`));
    startRevisionReminderJob();
  })
  .catch((error) => {
    console.error('Unable to start CodeRecall API:', error);
    process.exitCode = 1;
  });
