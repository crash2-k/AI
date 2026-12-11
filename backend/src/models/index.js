import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const { Schema, model } = mongoose;
const roles = ['admin', 'salesManager', 'salesRepresentative', 'marketingManager'];
const UserSchema = new Schema({ name: { type: String, required: true, trim: true }, email: { type: String, required: true, unique: true, lowercase: true, trim: true }, passwordHash: { type: String, required: true, select: false }, role: { type: String, enum: roles, default: 'salesRepresentative' }, status: { type: String, enum: ['active', 'inactive'], default: 'active' }, avatarColor: { type: String, default: '#5865f2' } }, { timestamps: true });
UserSchema.methods.setPassword = async function (password) { this.passwordHash = await bcrypt.hash(password, 12); };
UserSchema.methods.verifyPassword = function (password) { return bcrypt.compare(password, this.passwordHash); };
export const User = model('User', UserSchema);

const CompanySchema = new Schema({ name: { type: String, required: true, trim: true }, domain: { type: String, trim: true, lowercase: true }, industry: { type: String, default: 'Other' }, location: { type: String, default: '' }, size: { type: String, enum: ['1-50', '51-200', '201-500', '501-1000', '1000+', 'Unknown'], default: 'Unknown' }, website: String, description: String, owner: { type: Schema.Types.ObjectId, ref: 'User' }, intentScore: { type: Number, min: 0, max: 100, default: 0 }, intentLevel: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Low' }, lastActivityAt: Date, archivedAt: Date }, { timestamps: true });
CompanySchema.index({ name: 'text', domain: 'text', industry: 'text' });
export const Company = model('Company', CompanySchema);

const ContactSchema = new Schema({ firstName: { type: String, required: true, trim: true }, lastName: { type: String, required: true, trim: true }, email: { type: String, lowercase: true, trim: true }, title: String, phone: String, company: { type: Schema.Types.ObjectId, ref: 'Company', required: true }, owner: { type: Schema.Types.ObjectId, ref: 'User' }, archivedAt: Date }, { timestamps: true });
ContactSchema.index({ email: 1 });
export const Contact = model('Contact', ContactSchema);

const LeadSchema = new Schema({ title: { type: String, required: true, trim: true }, company: { type: Schema.Types.ObjectId, ref: 'Company' }, contact: { type: Schema.Types.ObjectId, ref: 'Contact' }, value: { type: Number, min: 0, default: 0 }, stage: { type: String, enum: ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost'], default: 'New' }, source: { type: String, default: 'Website' }, assignedTo: { type: Schema.Types.ObjectId, ref: 'User' }, owner: { type: Schema.Types.ObjectId, ref: 'User' }, notes: [{ text: String, author: { type: Schema.Types.ObjectId, ref: 'User' }, createdAt: { type: Date, default: Date.now } }], nextStep: String, dueDate: Date, archivedAt: Date }, { timestamps: true });
LeadSchema.index({ assignedTo: 1, archivedAt: 1, createdAt: -1 });
LeadSchema.index({ company: 1, archivedAt: 1 });
export const Lead = model('Lead', LeadSchema);

const ActivitySchema = new Schema({ eventId: { type: String, required: true, unique: true }, company: { type: Schema.Types.ObjectId, ref: 'Company' }, visitorId: String, sessionId: String, type: { type: String, required: true }, page: String, occurredAt: { type: Date, default: Date.now }, metadata: { type: Schema.Types.Mixed, default: {} }, points: { type: Number, default: 0 } }, { timestamps: true });
ActivitySchema.index({ company: 1, occurredAt: -1 });
export const Activity = model('Activity', ActivitySchema);

const CampaignSchema = new Schema({ name: { type: String, required: true, trim: true }, description: String, type: { type: String, default: 'Account-based' }, status: { type: String, enum: ['Draft', 'Active', 'Completed'], default: 'Draft' }, startDate: Date, endDate: Date, audience: { industry: String, location: String, size: String, minIntentScore: { type: Number, min: 0, max: 100, default: 0 } }, createdBy: { type: Schema.Types.ObjectId, ref: 'User' }, archivedAt: Date }, { timestamps: true });
export const Campaign = model('Campaign', CampaignSchema);
const CampaignAccountSchema = new Schema({ campaign: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true }, company: { type: Schema.Types.ObjectId, ref: 'Company', required: true }, addedAt: { type: Date, default: Date.now }, enquiries: { type: Number, default: 0 }, convertedLeads: { type: Number, default: 0 } }, { timestamps: true });
CampaignAccountSchema.index({ campaign: 1, company: 1 }, { unique: true });
export const CampaignAccount = model('CampaignAccount', CampaignAccountSchema);

const TaskSchema = new Schema({ title: { type: String, required: true, trim: true }, description: String, status: { type: String, enum: ['Open', 'In progress', 'Completed'], default: 'Open' }, priority: { type: String, enum: ['Low', 'Normal', 'High'], default: 'Normal' }, dueDate: Date, assignedTo: { type: Schema.Types.ObjectId, ref: 'User', required: true }, createdBy: { type: Schema.Types.ObjectId, ref: 'User' }, company: { type: Schema.Types.ObjectId, ref: 'Company' }, lead: { type: Schema.Types.ObjectId, ref: 'Lead' } }, { timestamps: true });
TaskSchema.index({ assignedTo: 1, status: 1, dueDate: 1 });
export const Task = model('Task', TaskSchema);

const NotificationSchema = new Schema({ recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, title: { type: String, required: true }, message: String, type: { type: String, default: 'info' }, relatedModel: String, relatedId: Schema.Types.ObjectId, readAt: Date }, { timestamps: true });
NotificationSchema.index({ recipient: 1, createdAt: -1 });
export const Notification = model('Notification', NotificationSchema);

