const request = require('supertest');
const app = require('../src/index');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

jest.setTimeout(30000);

// Cleanup and seed test data before all tests
beforeAll(async () => {
  // Clean
  await prisma.complaintHistory.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.notificationLog.deleteMany();
  await prisma.notice.deleteMany();
  await prisma.user.deleteMany();

  // Seed test settings
  await prisma.societySettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, overdueThresholdDays: 3 },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

// ─── Auth Tests ──────────────────────────────────────────────────────────────
describe('Authentication', () => {
  let residentToken, adminToken;
  let residentId, adminId;

  test('Resident registration succeeds with valid data', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Resident',
      email: 'test.resident@test.com',
      password: 'password123',
      apartmentNumber: '5A',
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('RESIDENT');
    expect(res.body.user.passwordHash).toBeUndefined();
    residentToken = res.body.token;
    residentId = res.body.user.id;
  });

  test('Registration fails with duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: 'test.resident@test.com',
      password: 'password123',
      apartmentNumber: '5A',
    });
    expect(res.status).toBe(409);
  });

  test('Registration always creates RESIDENT role (no admin via public endpoint)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky Admin',
      email: 'sneaky@test.com',
      password: 'password123',
      apartmentNumber: '1A',
      role: 'ADMIN', // Should be ignored
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('RESIDENT');
  });

  test('Login succeeds with valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'test.resident@test.com',
      password: 'password123',
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('Login fails with wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'test.resident@test.com',
      password: 'wrongpassword',
    });
    expect(res.status).toBe(401);
  });

  test('Login fails with unknown email', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@test.com',
      password: 'password123',
    });
    expect(res.status).toBe(401);
  });

  test('GET /me returns authenticated user', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${residentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('test.resident@test.com');
  });

  test('GET /me returns 401 without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  // Create admin for later tests
  test('Admin user can be created via database', async () => {
    const hash = await bcrypt.hash('adminpass123', 12);
    const admin = await prisma.user.create({
      data: {
        name: 'Test Admin',
        email: 'test.admin@test.com',
        passwordHash: hash,
        role: 'ADMIN',
      },
    });
    adminId = admin.id;

    const res = await request(app).post('/api/auth/login').send({
      email: 'test.admin@test.com',
      password: 'adminpass123',
    });
    expect(res.status).toBe(200);
    adminToken = res.body.token;

    // Store for use in other test suites
    global.residentToken = residentToken;
    global.adminToken = adminToken;
    global.residentId = residentId;
    global.adminId = adminId;
  });
});

// ─── Complaint Tests ──────────────────────────────────────────────────────────
describe('Complaints', () => {
  let complaintId;
  let secondResidentToken;

  beforeAll(async () => {
    // Create a second resident
    const res = await request(app).post('/api/auth/register').send({
      name: 'Second Resident',
      email: 'second.resident@test.com',
      password: 'password123',
      apartmentNumber: '6B',
    });
    secondResidentToken = res.body.token;
  });

  test('Resident can create a complaint', async () => {
    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${global.residentToken}`)
      .field('category', 'Plumbing')
      .field('description', 'Water leaking from bathroom pipe joint.');
    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(/^TCR-/);
    expect(res.body.status).toBe('OPEN');
    expect(res.body.priority).toBe('LOW');
    complaintId = res.body.id;
  });

  test('Complaint creation fails with invalid category', async () => {
    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${global.residentToken}`)
      .field('category', 'InvalidCategory')
      .field('description', 'Some description here.');
    expect(res.status).toBe(400);
  });

  test('Resident can view their own complaint', async () => {
    const res = await request(app)
      .get(`/api/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${global.residentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(complaintId);
  });

  test('Resident cannot view another resident complaint', async () => {
    const res = await request(app)
      .get(`/api/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${secondResidentToken}`);
    expect(res.status).toBe(403);
  });

  test('Admin can view any complaint', async () => {
    const res = await request(app)
      .get(`/api/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${global.adminToken}`);
    expect(res.status).toBe(200);
  });

  test('Admin can update complaint history (initial record exists)', async () => {
    const res = await request(app)
      .get(`/api/complaints/${complaintId}/history`)
      .set('Authorization', `Bearer ${global.adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    expect(res.body[0].newStatus).toBe('OPEN');
  });
});

// ─── Status Lifecycle Tests ───────────────────────────────────────────────────
describe('Status Lifecycle', () => {
  let complaintId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${global.residentToken}`)
      .field('category', 'Electrical')
      .field('description', 'Light not working in corridor area.');
    complaintId = res.body.id;
  });

  test('Admin can update status from OPEN to IN_PROGRESS', async () => {
    const res = await request(app)
      .post(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${global.adminToken}`)
      .send({ status: 'IN_PROGRESS', note: 'Electrician assigned.' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('IN_PROGRESS');
  });

  test('History record created on status change', async () => {
    const res = await request(app)
      .get(`/api/complaints/${complaintId}/history`)
      .set('Authorization', `Bearer ${global.adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    expect(res.body[1].previousStatus).toBe('OPEN');
    expect(res.body[1].newStatus).toBe('IN_PROGRESS');
    expect(res.body[1].note).toBe('Electrician assigned.');
  });

  test('Invalid status transition is rejected', async () => {
    // Cannot go from IN_PROGRESS back to OPEN
    const res = await request(app)
      .post(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${global.adminToken}`)
      .send({ status: 'OPEN' });
    expect(res.status).toBe(400);
  });

  test('Admin can update status to RESOLVED', async () => {
    const res = await request(app)
      .post(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${global.adminToken}`)
      .send({ status: 'RESOLVED', note: 'Issue fixed.' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('RESOLVED');
    expect(res.body.resolvedAt).toBeDefined();
  });

  test('Resident cannot change complaint status', async () => {
    const res = await request(app)
      .post(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${global.residentToken}`)
      .send({ status: 'OPEN' });
    expect(res.status).toBe(403);
  });
});

// ─── Priority Tests ───────────────────────────────────────────────────────────
describe('Priority', () => {
  let complaintId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${global.residentToken}`)
      .field('category', 'Security')
      .field('description', 'Gate intercom not functioning properly.');
    complaintId = res.body.id;
  });

  test('Admin can update complaint priority', async () => {
    const res = await request(app)
      .patch(`/api/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${global.adminToken}`)
      .send({ priority: 'HIGH' });
    expect(res.status).toBe(200);
    expect(res.body.priority).toBe('HIGH');
  });

  test('Resident cannot update priority', async () => {
    const res = await request(app)
      .patch(`/api/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${global.residentToken}`)
      .send({ priority: 'HIGH' });
    expect(res.status).toBe(403);
  });
});

// ─── Overdue Tests ────────────────────────────────────────────────────────────
describe('Overdue Detection', () => {
  const { computeOverdue } = require('../src/services/overdue');

  test('Complaint below threshold is not overdue', () => {
    const complaint = {
      status: 'OPEN',
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
    };
    const result = computeOverdue(complaint, 3);
    expect(result.overdue).toBe(false);
  });

  test('Complaint at threshold is overdue', () => {
    const complaint = {
      status: 'OPEN',
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 days ago
    };
    const result = computeOverdue(complaint, 3);
    expect(result.overdue).toBe(true);
    expect(result.overdueDays).toBe(1);
  });

  test('Resolved complaint is never overdue', () => {
    const complaint = {
      status: 'RESOLVED',
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    };
    const result = computeOverdue(complaint, 3);
    expect(result.overdue).toBe(false);
  });

  test('API returns overdue field on complaint', async () => {
    // Create complaint with a backdated date via DB directly
    const hash = await bcrypt.hash('pass123', 12);
    const u = await prisma.user.create({
      data: { name: 'Overdue Test', email: 'overdue@test.com', passwordHash: hash, role: 'RESIDENT', apartmentNumber: '99Z' },
    });
    const c = await prisma.complaint.create({
      data: {
        id: 'TCR-OVER',
        residentId: u.id,
        category: 'Plumbing',
        description: 'Old complaint for overdue test purposes.',
        status: 'OPEN',
        priority: 'LOW',
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
    });

    const loginRes = await request(app).post('/api/auth/login').send({ email: 'overdue@test.com', password: 'pass123' });
    const token = loginRes.body.token;

    const res = await request(app)
      .get(`/api/complaints/${c.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.overdue).toBe(true);
  });
});

// ─── Notice Tests ─────────────────────────────────────────────────────────────
describe('Notices', () => {
  let noticeId;

  test('Admin can create a notice', async () => {
    const res = await request(app)
      .post('/api/notices')
      .set('Authorization', `Bearer ${global.adminToken}`)
      .send({ title: 'Test Notice', content: 'This is a test notice content.', important: false });
    expect(res.status).toBe(201);
    noticeId = res.body.id;
  });

  test('Important notice is included in list at top', async () => {
    await request(app)
      .post('/api/notices')
      .set('Authorization', `Bearer ${global.adminToken}`)
      .send({ title: 'Important Notice', content: 'Critical information for residents.', important: true });

    const res = await request(app)
      .get('/api/notices')
      .set('Authorization', `Bearer ${global.residentToken}`);
    expect(res.status).toBe(200);
    expect(res.body[0].important).toBe(true);
  });

  test('Resident can view notices', async () => {
    const res = await request(app)
      .get('/api/notices')
      .set('Authorization', `Bearer ${global.residentToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('Resident cannot create notices', async () => {
    const res = await request(app)
      .post('/api/notices')
      .set('Authorization', `Bearer ${global.residentToken}`)
      .send({ title: 'Sneaky Notice', content: 'I should not be able to post this.', important: false });
    expect(res.status).toBe(403);
  });
});
