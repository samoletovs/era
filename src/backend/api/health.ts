import type { Request, Response } from 'express';
import { getHealthReport } from '../services/health.js';

export async function healthHandler(_req: Request, res: Response): Promise<void> {
  const report = await getHealthReport();
  if (report.status !== 'healthy') {
    console.warn(JSON.stringify({
      event: 'health_check_failed',
      failedChecks: Object.entries(report.checks)
        .filter(([, status]) => status !== 'healthy')
        .map(([name]) => name),
    }));
  }
  res.status(report.status === 'healthy' ? 200 : 503).json(report);
}
