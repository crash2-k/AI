import { Activity, Company, Notification, User } from '../models/index.js';

export const ACTIVITY_WEIGHTS = Object.freeze({ pricing_view: 20, product_view: 12, brochure_download: 25, contact_submit: 30, demo_request: 35, page_view: 3 });
export const classifyIntent = (score) => score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low';

export async function recordActivity(input, io) {
  const points = ACTIVITY_WEIGHTS[input.type] ?? 5;
  const activity = await Activity.create({ ...input, points });
  if (!activity.company) return { activity, duplicate: false };
  const company = await Company.findById(activity.company);
  if (!company) return { activity, duplicate: false };
  const aggregate = await Activity.aggregate([{ $match: { company: company._id } }, { $group: { _id: null, points: { $sum: '$points' }, lastActivityAt: { $max: '$occurredAt' } } }]);
  const score = Math.min(100, aggregate[0]?.points ?? 0);
  const level = classifyIntent(score);
  company.intentScore = score;
  company.intentLevel = level;
  company.lastActivityAt = aggregate[0]?.lastActivityAt;
  await company.save();
  if (level === 'High' && score - points < 70) {
    const recipients = await User.find({ role: { $in: ['admin', 'salesManager'] }, status: 'active' }).select('_id');
    const created = await Notification.insertMany(recipients.map(({ _id }) => ({ recipient: _id, title: 'High intent account', message: `${company.name} reached a buying intent score of ${score}.`, type: 'intent', relatedModel: 'Company', relatedId: company._id })));
    for (const notification of created) io?.to(`user:${notification.recipient}`).emit('notification:new', notification);
  }
  io?.emit('company:intent-updated', { companyId: String(company._id), intentScore: score, intentLevel: level });
  return { activity, company, duplicate: false };
}

