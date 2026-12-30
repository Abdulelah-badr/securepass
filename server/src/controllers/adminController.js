// Administration (FR-05.1, FR-08.5, FR-09). Every route using this controller is
// behind requireRole('admin').
import { HttpError } from '../middleware/errorHandler.js';
import { AnalysisHistory, AuditLog, PasswordResetToken, Session, User } from '../models/index.js';
import { audit } from '../services/audit.js';
import { updatePolicy } from '../services/policyService.js';
import { aggregateStats } from './historyController.js';
import { publicUser } from './authController.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function createAdminController() {
  return {
    async listUsers(req, res) {
      const { page, limit, search } = req.validatedQuery;
      const filter = search ? { $or: [{ email: { $regex: escapeRegex(search), $options: 'i' } }, { name: { $regex: escapeRegex(search), $options: 'i' } }] } : {};
      const [users, total] = await Promise.all([
        User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        User.countDocuments(filter),
      ]);
      res.json({ items: users.map((u) => ({ ...publicUser(u), disabled: u.disabled })), page, limit, total });
    },

    async updateUser(req, res) {
      if (req.params.id === req.user.id) throw new HttpError(409, 'SELF_MODIFICATION', 'You cannot change your own role or status');
      const user = await User.findById(req.params.id);
      if (!user) throw new HttpError(404, 'NOT_FOUND', 'User not found');
      if (req.body.role !== undefined) user.role = req.body.role;
      if (req.body.disabled !== undefined) user.disabled = req.body.disabled;
      await user.save();
      if (user.disabled) await Session.deleteMany({ userId: user._id });
      await audit('ADMIN_USER_UPDATED', { userId: req.user.id, targetId: user._id });
      res.json({ user: { ...publicUser(user), disabled: user.disabled } });
    },

    async deleteUser(req, res) {
      if (req.params.id === req.user.id) throw new HttpError(409, 'SELF_MODIFICATION', 'Delete your own account from your profile');
      const user = await User.findById(req.params.id);
      if (!user) throw new HttpError(404, 'NOT_FOUND', 'User not found');
      await Promise.all([
        AnalysisHistory.deleteMany({ userId: user._id }),
        Session.deleteMany({ userId: user._id }),
        PasswordResetToken.deleteMany({ userId: user._id }),
      ]);
      await User.deleteOne({ _id: user._id });
      await audit('ADMIN_USER_DELETED', { userId: req.user.id, targetId: user._id });
      res.status(204).end();
    },

    async statistics(req, res) {
      const [stats, totalUsers, admins] = await Promise.all([
        aggregateStats({}),
        User.countDocuments(),
        User.countDocuments({ role: 'admin' }),
      ]);
      res.json({ ...stats, totalUsers, admins });
    },

    async auditLogs(req, res) {
      const { page, limit, action } = req.validatedQuery;
      const filter = action ? { action } : {};
      const [items, total] = await Promise.all([
        AuditLog.find(filter).sort({ timestamp: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        AuditLog.countDocuments(filter),
      ]);
      res.json({
        items: items.map((a) => ({ id: String(a._id), action: a.action, outcome: a.outcome, userId: a.userId && String(a.userId), targetId: a.targetId && String(a.targetId), timestamp: a.timestamp })),
        page, limit, total,
      });
    },

    async updatePolicy(req, res) {
      const policy = await updatePolicy(req.body, req.user.id);
      await audit('POLICY_UPDATED', { userId: req.user.id });
      res.json({ policy });
    },
  };
}
