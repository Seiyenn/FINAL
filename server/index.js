import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { fail } from './util.js';
import accounts from './routes/accounts.js';
import scholarships from './routes/scholarships.js';
import applications from './routes/applications.js';
import documents from './routes/documents.js';
import reports from './routes/reports.js';

const app = express();

// CLIENT_URL can list several addresses, separated by commas
const origins = (process.env.CLIENT_URL || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : undefined));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api', accounts);
app.use('/api', scholarships);
app.use('/api', applications);
app.use('/api', documents);
app.use('/api', reports);

app.use('/api', (req, res) => fail(res, 404, 'Route not found'));

// Bad JSON bodies and anything else that slipped through
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return fail(res, 400, 'Invalid JSON');
  console.error(err);
  fail(res, 500, 'Something went wrong. Please try again.');
});

// Vercel runs the exported app itself; locally we start a server
if (!process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`API running at http://localhost:${port}`));
}

export default app;
