import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { Activity, Campaign, CampaignAccount, Company, Contact, Lead, Notification, Task, User } from '../models/index.js';
import { authenticate, allowRoles, canAccess } from '../middleware/auth.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { recordActivity } from '../services/intent.js';

export const router = Router();
const roles = ['admin', 'salesManager', 'salesRepresentative', 'marketingManager'];
const sign = (user) => jwt.sign({ sub: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
const present = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role, status: user.status, avatarColor: user.avatarColor });
const idParam = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid record id');
const parsePage = (query) => z.object({ page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) }).passthrough().parse(query);

router.get('/health', (req, res) => res.json({ status: 'ok', service: 'marketpulse-api' }));

router.post('/auth/login', asyncHandler(async (req, res) => {
  const body = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
  const user = await User.findOne({ email: body.email.toLowerCase() }).select('+passwordHash');
  if (!user || user.status !== 'active' || !(await bcrypt.compare(body.password, user.passwordHash))) throw new AppError(401, 'Email or password is incorrect.');
  const token = sign(user);
  if (process.env.NODE_ENV === 'production' && process.env.AUTH_TRANSPORT !== 'bearer') {
    const secure = process.env.COOKIE_SECURE === 'false' ? '' : ' Secure;';
    res.append('Set-Cookie', `marketpulse_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800;${secure}`);
    res.json({ user: present(user) });
  } else res.json({ token, user: present(user) });
}));
router.post('/auth/logout', (req, res) => { const secure = process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false' ? ' Secure;' : ''; res.append('Set-Cookie', `marketpulse_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0;${secure}`); res.status(204).end(); });
router.post('/activities', asyncHandler(async (req, res, next) => {
  const eventKey = process.env.DEMO_EVENT_KEY;
  if (!eventKey || req.get('x-demo-event-key') !== eventKey) return next(new AppError(401, 'A valid trusted event-source key is required.'));
  const body = z.object({ eventId: z.string().min(8).max(120), company: z.string().regex(/^[a-f\d]{24}$/i).optional(), visitorId: z.string().max(120).optional(), sessionId: z.string().max(120).optional(), type: z.enum(['pricing_view', 'product_view', 'brochure_download', 'contact_submit', 'demo_request', 'page_view']), page: z.string().max(300).optional(), occurredAt: z.coerce.date().optional(), metadata: z.record(z.string(), z.unknown()).optional() }).parse(req.body);
  if (body.company && !(await Company.exists({ _id: body.company }))) throw new AppError(400, 'Company not found.');
  try { const result = await recordActivity(body, req.app.get('io')); res.status(201).json(result); }
  catch (error) { if (error.code !== 11000) throw error; const existing = await Activity.findOne({ eventId: body.eventId }); res.json({ activity: existing, duplicate: true }); }
}));
router.use(authenticate);
router.get('/auth/me', (req, res) => res.json({ user: present(req.user) }));
router.patch('/auth/me', asyncHandler(async (req, res) => {
  const body = z.object({ name: z.string().trim().min(2).max(80).optional(), avatarColor: z.string().regex(/^#[\da-f]{6}$/i).optional(), currentPassword: z.string().optional(), newPassword: z.string().min(10).optional() }).parse(req.body);
  if (body.name) req.user.name = body.name;
  if (body.avatarColor) req.user.avatarColor = body.avatarColor;
  if (body.newPassword) {
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!body.currentPassword || !(await user.verifyPassword(body.currentPassword))) throw new AppError(400, 'Current password is incorrect.');
    await user.setPassword(body.newPassword); await user.save();
  } else await req.user.save();
  res.json({ user: present(req.user) });
}));

router.get('/team', asyncHandler(async (req, res) => res.json(await User.find({ status: 'active' }).select('name role avatarColor').sort('name'))));
router.get('/users', allowRoles('admin'), asyncHandler(async (req, res) => {
  const { page, limit } = parsePage(req.query); const filter = {};
  if (req.query.q) { const escaped = String(req.query.q).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); filter.$or = [{ name: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }]; }
  if (req.query.status) filter.status = req.query.status;
  const [items, total] = await Promise.all([User.find(filter).select('-passwordHash').sort('name').skip((page - 1) * limit).limit(limit), User.countDocuments(filter)]);
  res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
}));
router.post('/users', allowRoles('admin'), asyncHandler(async (req, res) => {
  const body = z.object({ name: z.string().trim().min(2), email: z.string().email(), password: z.string().min(10), role: z.enum(roles), status: z.enum(['active', 'inactive']).optional() }).parse(req.body);
  const user = new User({ name: body.name, email: body.email, role: body.role, status: body.status }); await user.setPassword(body.password); await user.save(); res.status(201).json(present(user));
}));
router.patch('/users/:id', allowRoles('admin'), asyncHandler(async (req, res) => {
  const body = z.object({ name: z.string().trim().min(2).optional(), role: z.enum(roles).optional(), status: z.enum(['active', 'inactive']).optional() }).parse(req.body);
  const targetId = idParam.parse(req.params.id);
  const target = await User.findById(targetId); if (!target) throw new AppError(404, 'User not found.');
  if (target.role === 'admin' && target.status === 'active' && ((body.role && body.role !== 'admin') || body.status === 'inactive') && await User.countDocuments({ role: 'admin', status: 'active' }) <= 1) throw new AppError(400, 'At least one active administrator must remain.');
  const user = await User.findByIdAndUpdate(targetId, body, { returnDocument: 'after', runValidators: true }); res.json(present(user));
}));

function scopedFilter(user, Model) {
  if (user.role === 'salesRepresentative' && [Lead, Task].includes(Model)) return { $or: [{ assignedTo: user._id }, { owner: user._id }, { createdBy: user._id }] };
  if (user.role === 'salesRepresentative' && [Company, Contact].includes(Model)) return { owner: user._id };
  return {};
}
async function canAccessRecord(user, path, record) {
  if (canAccess(user, record)) return true;
  if (user.role !== 'salesRepresentative') return false;
  const companyId = path === 'companies' ? record._id : path === 'contacts' ? record.company?._id || record.company : null;
  return Boolean(companyId && await Lead.exists({ company: companyId, assignedTo: user._id, archivedAt: null }));
}
const specs = {
  companies: { Model: Company, populate: '', searchable: ['name', 'domain', 'industry', 'location'], sort: ['name', 'industry', 'intentScore', 'createdAt'], createRoles: roles, updateRoles: roles, fields: ['name', 'domain', 'industry', 'location', 'size', 'website', 'description'] },
  contacts: { Model: Contact, populate: 'company', searchable: ['firstName', 'lastName', 'email', 'title'], sort: ['firstName', 'lastName', 'createdAt'], createRoles: roles, updateRoles: roles, fields: ['firstName', 'lastName', 'email', 'title', 'phone', 'company'] },
  leads: { Model: Lead, populate: 'company contact assignedTo', searchable: ['title', 'stage', 'source'], sort: ['title', 'stage', 'value', 'dueDate', 'createdAt'], createRoles: roles, updateRoles: roles, fields: ['title', 'company', 'contact', 'value', 'stage', 'source', 'assignedTo', 'nextStep', 'dueDate'] },
  tasks: { Model: Task, populate: 'assignedTo company lead', searchable: ['title', 'status', 'priority'], sort: ['title', 'status', 'dueDate', 'createdAt'], createRoles: roles, updateRoles: roles, fields: ['title', 'description', 'status', 'priority', 'dueDate', 'assignedTo', 'company', 'lead'] },
  campaigns: { Model: Campaign, populate: 'createdBy', searchable: ['name', 'status', 'type'], sort: ['name', 'status', 'startDate', 'createdAt'], createRoles: ['admin', 'marketingManager'], updateRoles: ['admin', 'marketingManager'], fields: ['name', 'description', 'type', 'status', 'startDate', 'endDate', 'audience'] }
};
for (const [path, spec] of Object.entries(specs)) {
  const base = `/${path}`;
  router.get(base, asyncHandler(async (req, res) => {
    const query = z.object({ ...{ page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) }, q: z.string().max(100).optional(), order: z.enum(['asc', 'desc']).optional(), sort: z.string().optional() }).passthrough().parse(req.query);
    if (query.sort && !spec.sort.includes(query.sort)) throw new AppError(400, 'Unsupported sort field.');
    if (req.query.assignedTo) idParam.parse(req.query.assignedTo);
    if (req.query.company) idParam.parse(req.query.company);
    if (path === 'leads' && req.query.stage) z.enum(['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost']).parse(req.query.stage);
    if (path === 'tasks' && req.query.status) z.enum(['Open', 'In progress', 'Completed']).parse(req.query.status);
    if (path === 'campaigns' && req.query.status) z.enum(['Draft', 'Active', 'Completed']).parse(req.query.status);
    if (path === 'companies' && req.query.intentLevel) z.enum(['Low', 'Medium', 'High']).parse(req.query.intentLevel);
    if (path === 'companies' && req.query.minIntentScore) z.coerce.number().min(0).max(100).parse(req.query.minIntentScore);
    if (path === 'tasks' && req.query.due) z.enum(['overdue', 'upcoming']).parse(req.query.due);
    const page = query.page; const limit = query.limit;
    const filter = { ...scopedFilter(req.user, spec.Model), archivedAt: null };
    if (req.user.role === 'salesRepresentative' && ['companies', 'contacts'].includes(path)) {
      const assignedCompanyIds = await Lead.distinct('company', { assignedTo: req.user._id, archivedAt: null, company: { $ne: null } });
      filter.$or = path === 'companies' ? [{ owner: req.user._id }, { _id: { $in: assignedCompanyIds } }] : [{ owner: req.user._id }, { company: { $in: assignedCompanyIds } }];
    }
    if (req.query.q) {
      const escaped = String(req.query.q).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const scope = filter.$or ? { $or: filter.$or } : null;
      delete filter.$or;
      filter.$and = [scope, { $or: spec.searchable.map((field) => ({ [field]: { $regex: escaped, $options: 'i' } })) }].filter(Boolean);
    }
    for (const field of ['stage', 'status', 'industry', 'size', 'intentLevel', 'assignedTo', 'company', 'priority']) if (req.query[field]) filter[field] = req.query[field];
    if (path === 'companies' && req.query.minIntentScore) filter.intentScore = { $gte: Number(req.query.minIntentScore) };
    if (path === 'tasks' && req.query.due === 'overdue') { filter.dueDate = { $lt: new Date() }; filter.status = { $ne: 'Completed' }; }
    if (path === 'tasks' && req.query.due === 'upcoming') { filter.dueDate = { $gte: new Date(), $lte: new Date(Date.now() + 7 * 86400000) }; }
    const sortField = query.sort || 'createdAt'; const direction = query.order === 'asc' ? 1 : -1;
    const [items, total] = await Promise.all([spec.Model.find(filter).populate(spec.populate).sort({ [sortField]: direction }).skip((page - 1) * limit).limit(limit), spec.Model.countDocuments(filter)]);
    res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  }));
  router.post(base, allowRoles(...spec.createRoles), asyncHandler(async (req, res) => {
    const body = Object.fromEntries(Object.entries(req.body).filter(([key]) => spec.fields.includes(key)));
    if (path === 'companies') body.owner = req.user._id;
    if (path === 'contacts') body.owner = req.user._id;
    if (path === 'leads') { body.owner = req.user._id; if (body.assignedTo && !['admin', 'salesManager'].includes(req.user.role)) throw new AppError(403, 'Only managers can assign leads.'); }
    if (path === 'tasks') body.createdBy = req.user._id;
    if (path === 'campaigns') body.createdBy = req.user._id;
    if (path === 'contacts') { const company = await Company.findById(body.company); if (!company) throw new AppError(400, 'Choose an existing company.'); if (!await canAccessRecord(req.user, 'companies', company)) throw new AppError(403, 'You cannot add contacts to this company.'); }
    if (path === 'leads') {
      if (body.company) { const company = await Company.findById(body.company); if (!company) throw new AppError(400, 'Choose an existing company.'); if (!await canAccessRecord(req.user, 'companies', company)) throw new AppError(403, 'You cannot create a lead for this company.'); }
      if (body.assignedTo && !(await User.exists({ _id: body.assignedTo, role: 'salesRepresentative', status: 'active' }))) throw new AppError(400, 'Choose an active sales representative.');
    }
    if (path === 'leads' && body.contact && !(await Contact.exists({ _id: body.contact, ...(body.company ? { company: body.company } : {}) }))) throw new AppError(400, 'The contact must belong to the selected company.');
    if (path === 'tasks' && !body.assignedTo) body.assignedTo = req.user._id;
    if (path === 'tasks') {
      if (!(await User.exists({ _id: body.assignedTo, status: 'active' }))) throw new AppError(400, 'Choose an active assignee.');
      if (body.company) { const company = await Company.findById(body.company); if (!company) throw new AppError(400, 'Choose an existing company.'); if (!await canAccessRecord(req.user, 'companies', company)) throw new AppError(403, 'You cannot create a task for this company.'); }
      if (body.lead) { const lead = await Lead.findById(body.lead); if (!lead) throw new AppError(400, 'Choose an existing lead.'); if (!canAccess(req.user, lead)) throw new AppError(403, 'You cannot create a task for this lead.'); }
    }
    const item = await spec.Model.create(body); await item.populate(spec.populate); res.status(201).json(item);
  }));
  router.get(`${base}/:id`, asyncHandler(async (req, res) => {
    const item = await spec.Model.findById(idParam.parse(req.params.id)).populate(spec.populate); if (!item) throw new AppError(404, 'Record not found.');
    if (!await canAccessRecord(req.user, path, item)) throw new AppError(403, 'You do not have permission to view this record.'); res.json(item);
  }));
  router.patch(`${base}/:id`, asyncHandler(async (req, res) => {
    if (!spec.updateRoles.includes(req.user.role)) throw new AppError(403, 'You do not have permission to update this record.');
    const item = await spec.Model.findById(idParam.parse(req.params.id)); if (!item) throw new AppError(404, 'Record not found.');
    if (!await canAccessRecord(req.user, path, item)) throw new AppError(403, 'You do not have permission to update this record.');
    if (path === 'contacts' && req.body.company !== undefined) { const company = await Company.findById(req.body.company); if (!company) throw new AppError(400, 'Choose an existing company.'); if (!await canAccessRecord(req.user, 'companies', company)) throw new AppError(403, 'You cannot move this contact to that company.'); }
    if (path === 'leads' && req.body.company !== undefined) { const company = await Company.findById(req.body.company); if (!company) throw new AppError(400, 'Choose an existing company.'); if (!await canAccessRecord(req.user, 'companies', company)) throw new AppError(403, 'You cannot move this lead to that company.'); }
    if (path === 'leads' && req.body.contact) {
      const nextCompany = req.body.company !== undefined ? req.body.company : item.company;
      if (!(await Contact.exists({ _id: req.body.contact, ...(nextCompany ? { company: nextCompany } : {}) }))) throw new AppError(400, 'The contact must belong to the selected company.');
    }
    if (path === 'leads' && req.body.company !== undefined && item.contact && req.body.contact === undefined) {
      if (!(await Contact.exists({ _id: item.contact, company: req.body.company }))) throw new AppError(400, 'The current contact does not belong to the selected company.');
    }
    if (path === 'tasks' && req.body.assignedTo !== undefined && !(await User.exists({ _id: req.body.assignedTo, status: 'active' }))) throw new AppError(400, 'Choose an active assignee.');
    if (path === 'tasks' && req.body.company !== undefined) { const company = await Company.findById(req.body.company); if (!company) throw new AppError(400, 'Choose an existing company.'); if (!await canAccessRecord(req.user, 'companies', company)) throw new AppError(403, 'You cannot move this task to that company.'); }
    if (path === 'tasks' && req.body.lead !== undefined && req.body.lead) { const lead = await Lead.findById(req.body.lead); if (!lead) throw new AppError(400, 'Choose an existing lead.'); if (!canAccess(req.user, lead)) throw new AppError(403, 'You cannot move this task to that lead.'); }
    if (path === 'leads' && req.body.assignedTo !== undefined) {
      if (!['admin', 'salesManager'].includes(req.user.role)) throw new AppError(403, 'Only managers can assign leads.');
      if (!(await User.exists({ _id: req.body.assignedTo, role: 'salesRepresentative', status: 'active' }))) throw new AppError(400, 'Choose an active sales representative.');
    }
    for (const [key, value] of Object.entries(req.body)) if (spec.fields.includes(key)) item[key] = value;
    await item.save(); await item.populate(spec.populate); res.json(item);
  }));
  router.delete(`${base}/:id`, allowRoles('admin', ...(path === 'campaigns' ? ['marketingManager'] : [])), asyncHandler(async (req, res) => {
    const item = await spec.Model.findById(idParam.parse(req.params.id)); if (!item) throw new AppError(404, 'Record not found.');
    item.archivedAt = new Date(); await item.save(); res.status(204).end();
  }));
}

router.get('/campaigns/:id/accounts', asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(idParam.parse(req.params.id)); if (!campaign) throw new AppError(404, 'Campaign not found.');
  if (!canAccess(req.user, campaign)) throw new AppError(403, 'You do not have permission to view this campaign.');
  res.json(await CampaignAccount.find({ campaign: campaign._id }).populate('company').sort('-addedAt'));
}));
router.get('/campaigns/:id/performance', asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(idParam.parse(req.params.id)); if (!campaign) throw new AppError(404, 'Campaign not found.');
  if (!canAccess(req.user, campaign)) throw new AppError(403, 'You do not have permission to view this campaign.');
  const [totals, accounts] = await Promise.all([
    CampaignAccount.aggregate([{ $match: { campaign: campaign._id } }, { $group: { _id: null, accounts: { $sum: 1 }, enquiries: { $sum: '$enquiries' }, convertedLeads: { $sum: '$convertedLeads' } } }]),
    CampaignAccount.find({ campaign: campaign._id }).populate('company').sort('-addedAt')
  ]);
  const summary = totals[0] || { accounts: 0, enquiries: 0, convertedLeads: 0 };
  res.json({ ...summary, conversionRate: summary.enquiries ? Math.round(summary.convertedLeads / summary.enquiries * 100) : 0, accountsList: accounts });
}));
router.patch('/campaigns/:id/accounts/:accountId/performance', allowRoles('admin', 'marketingManager'), asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(idParam.parse(req.params.id)); if (!campaign) throw new AppError(404, 'Campaign not found.');
  const body = z.object({ enquiries: z.number().int().min(0).max(100000000), convertedLeads: z.number().int().min(0).max(100000000) }).strict().parse(req.body);
  if (body.convertedLeads > body.enquiries) throw new AppError(400, 'Converted leads cannot exceed enquiries.');
  const account = await CampaignAccount.findOneAndUpdate({ _id: idParam.parse(req.params.accountId), campaign: campaign._id }, body, { new: true, runValidators: true }).populate('company');
  if (!account) throw new AppError(404, 'Campaign account not found.');
  res.json(account);
}));
router.post('/campaigns/:id/audience', allowRoles('admin', 'marketingManager'), asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(idParam.parse(req.params.id)); if (!campaign) throw new AppError(404, 'Campaign not found.');
  const criteria = z.object({ industry: z.string().optional(), location: z.string().optional(), size: z.string().optional(), minIntentScore: z.number().min(0).max(100).optional() }).parse(req.body);
  campaign.audience = criteria; await campaign.save();
  const filter = { archivedAt: null }; for (const key of ['industry', 'location', 'size']) if (criteria[key]) filter[key] = criteria[key]; if (criteria.minIntentScore) filter.intentScore = { $gte: criteria.minIntentScore };
  const companies = await Company.find(filter).select('_id');
  const companyIds = companies.map(({ _id }) => _id);
  if (companyIds.length) {
    const operations = companyIds.map((company) => ({
      updateOne: {
        filter: { campaign: campaign._id, company },
        update: { $setOnInsert: { campaign: campaign._id, company, addedAt: new Date() } },
        upsert: true
      }
    }));
    await CampaignAccount.bulkWrite(operations, { ordered: false });
  }
  await CampaignAccount.deleteMany({ campaign: campaign._id, company: { $nin: companyIds } });
  res.json({ count: companies.length, accounts: await CampaignAccount.find({ campaign: campaign._id }).populate('company') });
}));

router.get('/activities', asyncHandler(async (req, res) => {
  const { page, limit } = parsePage(req.query);
  const filter = {}; if (req.query.company) filter.company = req.query.company; if (req.query.type) filter.type = req.query.type;
  if (req.query.company) idParam.parse(req.query.company);
  if (req.user.role === 'salesRepresentative') {
    const companyIds = await Company.distinct('_id', { owner: req.user._id, archivedAt: null });
    const assignedCompanyIds = await Lead.distinct('company', { assignedTo: req.user._id, archivedAt: null, company: { $ne: null } });
    const visibleCompanies = [...new Set([...companyIds, ...assignedCompanyIds].map(String))];
    filter.company = { $in: visibleCompanies };
  }
  if (req.query.q) { const escaped = String(req.query.q).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); filter.$or = [{ type: { $regex: escaped, $options: 'i' } }, { page: { $regex: escaped, $options: 'i' } }, { sessionId: { $regex: escaped, $options: 'i' } }]; }
  const [items, total] = await Promise.all([Activity.find(filter).populate('company').sort('-occurredAt').skip((page - 1) * limit).limit(limit), Activity.countDocuments(filter)]);
  res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
}));

router.get('/notifications', asyncHandler(async (req, res) => res.json(await Notification.find({ recipient: req.user._id }).sort('-createdAt').limit(50))));
router.patch('/notifications/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
  res.json({ success: true });
}));
router.patch('/notifications/:id/read', asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate({ _id: idParam.parse(req.params.id), recipient: req.user._id }, { readAt: new Date() }, { new: true }); if (!notification) throw new AppError(404, 'Notification not found.'); res.json(notification);
}));

router.get('/dashboard', asyncHandler(async (req, res) => {
  const leadScope = scopedFilter(req.user, Lead); const taskScope = scopedFilter(req.user, Task);
  const [companies, contacts, leadTotal, highIntent, campaigns, leadsByStage, companiesByIndustry, monthlyLeads, tasks, recentLeads, highIntentCompanies] = await Promise.all([
    Company.countDocuments({ archivedAt: null, ...scopedFilter(req.user, Company) }), Contact.countDocuments({ archivedAt: null, ...scopedFilter(req.user, Contact) }), Lead.countDocuments({ archivedAt: null, ...leadScope }), Company.countDocuments({ intentLevel: 'High', archivedAt: null, ...scopedFilter(req.user, Company) }), Campaign.countDocuments({ status: 'Active', archivedAt: null }),
    Lead.aggregate([{ $match: { archivedAt: null, ...leadScope } }, { $group: { _id: '$stage', count: { $sum: 1 }, value: { $sum: '$value' } } }]),
    Company.aggregate([{ $match: { archivedAt: null, ...scopedFilter(req.user, Company) } }, { $group: { _id: '$industry', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 6 }]),
    Lead.aggregate([{ $match: { createdAt: { $gte: new Date(Date.now() - 180 * 86400000) }, ...leadScope } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Task.find({ ...taskScope, status: { $ne: 'Completed' } }).populate('assignedTo company').sort('dueDate').limit(6),
    Lead.find({ ...leadScope, archivedAt: null }).populate('company assignedTo').sort('-createdAt').limit(6),
    Company.find({ intentLevel: 'High', archivedAt: null, ...scopedFilter(req.user, Company) }).sort('-intentScore').limit(5)
  ]);
  const converted = leadsByStage.find((x) => x._id === 'Converted')?.count || 0; const pipelineValue = leadsByStage.filter((x) => !['Converted', 'Lost'].includes(x._id)).reduce((sum, x) => sum + x.value, 0);
  res.json({ metrics: { companies, contacts, leads: leadTotal, highIntent, activeCampaigns: campaigns, converted, conversionRate: leadTotal ? Math.round(converted / leadTotal * 100) : 0, pipelineValue }, leadsByStage, companiesByIndustry, monthlyLeads, tasks, recentLeads, highIntentCompanies });
}));

router.use((req, res, next) => next(new AppError(404, 'API route not found.')));

