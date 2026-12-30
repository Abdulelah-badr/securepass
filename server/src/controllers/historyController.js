// Analysis history (FR-06, FR-08 for the signed-in user). Entries are created only
// from summaries signed by the analysis engine; the password itself never arrives here.
import mongoose from 'mongoose';

import { HttpError } from '../middleware/errorHandler.js';
import { AnalysisHistory } from '../models/index.js';
import { audit } from '../services/audit.js';
import { historyToCsv } from '../services/reports.js';
import { shapeStatistics } from '../services/statistics.js';
import { verifySummaryToken } from '../security/analysisToken.js';

const toEntry = (d) => ({
  id: String(d._id), score: d.score, strengthLevel: d.strengthLevel, entropyBits: d.entropyBits,
  issues: d.detectedIssues, recommendations: d.recommendations, breached: d.breached, createdAt: d.createdAt,
});

export async function aggregateStats(match) {
  const [result] = await AnalysisHistory.aggregate([
    { $match: match },
    {
      $facet: {
        totals: [{ $group: { _id: null, count: { $sum: 1 }, avg: { $avg: '$score' }, breached: { $sum: { $cond: ['$breached', 1, 0] } } } }],
        byLevel: [{ $group: { _id: '$strengthLevel', count: { $sum: 1 } } }],
        byIssue: [{ $unwind: '$detectedIssues' }, { $group: { _id: '$detectedIssues', count: { $sum: 1 } } }],
        daily: [
          { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 86400 * 1000) } } },
          { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 }, averageScore: { $avg: '$score' } } },
          { $sort: { _id: 1 } },
        ],
      },
    },
  ]);
  const totals = result.totals[0] ?? { count: 0, avg: null, breached: 0 };
  return shapeStatistics({
    totalAnalyses: totals.count, averageScore: totals.avg, breachedCount: totals.breached,
    byLevel: result.byLevel, byIssue: result.byIssue, daily: result.daily,
  });
}

export function createHistoryController(config) {
  return {
    async create(req, res) {
      if (!config.signingSecret) throw new HttpError(503, 'HISTORY_UNAVAILABLE', 'History saving is not configured');
      let summary;
      try {
        summary = verifySummaryToken(req.body.summaryToken, config.signingSecret);
      } catch {
        throw new HttpError(400, 'INVALID_SUMMARY', 'Analysis summary could not be verified. Analyse the password again.');
      }
      try {
        const doc = await AnalysisHistory.create({
          userId: req.user.id, score: summary.score, strengthLevel: summary.strengthLevel,
          entropyBits: summary.entropyBits, detectedIssues: summary.issues,
          recommendations: summary.recommendations, breached: summary.breached, jti: summary.jti,
        });
        res.status(201).json({ entry: toEntry(doc) });
      } catch (err) {
        if (err?.code === 11000) throw new HttpError(409, 'ALREADY_SAVED', 'This analysis is already in your history');
        throw err;
      }
    },

    async list(req, res) {
      const { page, limit } = req.validatedQuery;
      const filter = { userId: req.user.id };
      const [items, total] = await Promise.all([
        AnalysisHistory.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        AnalysisHistory.countDocuments(filter),
      ]);
      res.json({ items: items.map(toEntry), page, limit, total });
    },

    async summary(req, res) {
      res.json(await aggregateStats({ userId: new mongoose.Types.ObjectId(req.user.id) }));
    },

    async report(req, res) {
      const items = await AnalysisHistory.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(5000).lean();
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="securepass-history.csv"');
      res.send(historyToCsv(items.map((d) => ({ ...d, issues: d.detectedIssues }))));
    },

    async remove(req, res) {
      const { deletedCount } = await AnalysisHistory.deleteOne({ _id: req.params.id, userId: req.user.id });
      if (!deletedCount) throw new HttpError(404, 'NOT_FOUND', 'History entry not found');
      res.status(204).end();
    },

    async clear(req, res) {
      await AnalysisHistory.deleteMany({ userId: req.user.id });
      await audit('HISTORY_CLEARED', { userId: req.user.id });
      res.status(204).end();
    },
  };
}
