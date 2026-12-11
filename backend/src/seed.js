import 'dotenv/config';
import { connectDatabase } from './config/database.js';
import { User, Company, Contact, Lead, Campaign, CampaignAccount, Task, Activity } from './models/index.js';

if (process.env.NODE_ENV === 'production') throw new Error('Demo seeding is disabled in production. Use the admin:create command to provision an administrator.');
await connectDatabase();
const password = process.env.SEED_ADMIN_PASSWORD;
if (!password || password.length < 14) throw new Error('Set a unique SEED_ADMIN_PASSWORD of at least 14 characters before seeding.');
let admin = await User.findOne({ email: 'admin@marketpulse.local' });
if (!admin) { admin = new User({ name: 'Alex Morgan', email: 'admin@marketpulse.local', role: 'admin', status: 'active' }); await admin.setPassword(password); await admin.save(); }
const demoUsers = [];
for (const entry of [
  ['Jordan Lee', 'jordan@marketpulse.local', 'salesManager'], ['Taylor Kim', 'taylor@marketpulse.local', 'salesRepresentative'], ['Morgan Patel', 'morgan@marketpulse.local', 'marketingManager']
]) { let user = await User.findOne({ email: entry[1] }); if (!user) { user = new User({ name: entry[0], email: entry[1], role: entry[2] }); await user.setPassword(password); await user.save(); } demoUsers.push(user); }
if (!(await Company.countDocuments())) {
  const companies = await Company.insertMany([
    { name: 'Northstar Systems', domain: 'northstar.io', industry: 'Technology', location: 'New York, US', size: '201-500', intentScore: 84, intentLevel: 'High', owner: demoUsers[1]._id, lastActivityAt: new Date() },
    { name: 'Aperture Health', domain: 'aperture.health', industry: 'Healthcare', location: 'Chicago, US', size: '501-1000', intentScore: 58, intentLevel: 'Medium', owner: demoUsers[1]._id },
    { name: 'Bluepeak Logistics', domain: 'bluepeak.co', industry: 'Logistics', location: 'Austin, US', size: '51-200', intentScore: 72, intentLevel: 'High', owner: demoUsers[1]._id },
    { name: 'Form & Field', domain: 'formfield.design', industry: 'Retail', location: 'London, UK', size: '1-50', intentScore: 27, intentLevel: 'Low', owner: demoUsers[1]._id },
    { name: 'Meridian Finance', domain: 'meridian.finance', industry: 'Finance', location: 'Toronto, CA', size: '201-500', intentScore: 46, intentLevel: 'Medium', owner: demoUsers[1]._id },
    { name: 'Cedar Labs', domain: 'cedarlabs.ai', industry: 'Technology', location: 'Seattle, US', size: '51-200', intentScore: 19, intentLevel: 'Low', owner: demoUsers[1]._id }
  ]);
  const contacts = await Contact.insertMany(companies.slice(0, 4).map((company, i) => ({ firstName: ['Sam', 'Priya', 'Jamie', 'Ari'][i], lastName: ['Rivera', 'Shah', 'Chen', 'Morgan'][i], email: `contact${i + 1}@example.com`, title: ['VP Operations', 'IT Director', 'Head of Procurement', 'Marketing Lead'][i], company: company._id, owner: demoUsers[1]._id })));
  await Lead.insertMany(companies.slice(0, 5).map((company, i) => ({ title: ['ERP platform evaluation', 'Supply chain modernization', 'Enterprise analytics rollout', 'Digital storefront refresh', 'Finance automation'][i], company: company._id, contact: contacts[i % contacts.length]._id, stage: ['Qualified', 'Proposal', 'Contacted', 'New', 'Negotiation'][i], value: [42000, 68000, 25000, 14000, 51000][i], assignedTo: demoUsers[1]._id, owner: demoUsers[0]._id, source: ['Website', 'Referral', 'Product demo', 'Website', 'Event'][i] })));
  const campaign = await Campaign.create({ name: 'Q4 Enterprise Intent', description: 'Accounts showing strong product interest', status: 'Active', type: 'Account-based', audience: { minIntentScore: 60 }, createdBy: demoUsers[2]._id });
  await CampaignAccount.insertMany(companies.slice(0, 3).map((company) => ({ campaign: campaign._id, company: company._id })));
  await Task.insertMany([{ title: 'Schedule discovery call', status: 'Open', priority: 'High', dueDate: new Date(Date.now() + 86400000), assignedTo: demoUsers[1]._id, createdBy: demoUsers[0]._id, company: companies[0]._id }, { title: 'Send pricing overview', status: 'In progress', priority: 'Normal', dueDate: new Date(Date.now() + 2 * 86400000), assignedTo: demoUsers[1]._id, createdBy: demoUsers[0]._id, company: companies[1]._id }]);
  await Activity.insertMany([{ eventId: 'demo-northstar-pricing', company: companies[0]._id, type: 'pricing_view', page: '/pricing', points: 20 }, { eventId: 'demo-northstar-download', company: companies[0]._id, type: 'brochure_download', page: '/resources/overview', points: 25 }, { eventId: 'demo-aperture-product', company: companies[1]._id, type: 'product_view', page: '/product', points: 12 }]);
}
console.info('Seed complete. Sign in as admin@marketpulse.local with the password configured in SEED_ADMIN_PASSWORD.');
process.exit(0);

