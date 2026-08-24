require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function seed() {
  console.log('Seeding The Common Room database...');

  // ─── Society Settings ───────────────────────────────────────────────────────
  await prisma.societySettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      overdueThresholdDays: 3,
      societyName: 'The Common Room',
      contactEmail: 'admin@thecommonroom.in',
    },
  });

  // ─── Users ───────────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('admin123', 12);
  const residentHash = await bcrypt.hash('resident123', 12);

  const admin1 = await prisma.user.upsert({
    where: { email: 'admin@thecommonroom.in' },
    update: {},
    create: {
      name: 'Priya Sharma',
      email: 'admin@thecommonroom.in',
      passwordHash: adminHash,
      role: 'ADMIN',
      apartmentNumber: null,
      phone: '+91 98765 00001',
    },
  });

  const admin2 = await prisma.user.upsert({
    where: { email: 'ops@thecommonroom.in' },
    update: {},
    create: {
      name: 'Karthik Menon',
      email: 'ops@thecommonroom.in',
      passwordHash: adminHash,
      role: 'ADMIN',
      apartmentNumber: null,
      phone: '+91 98765 00002',
    },
  });

  const residents = await Promise.all([
    prisma.user.upsert({
      where: { email: 'ananya.iyer@resident.in' },
      update: {},
      create: {
        name: 'Ananya Iyer',
        email: 'ananya.iyer@resident.in',
        passwordHash: residentHash,
        role: 'RESIDENT',
        apartmentNumber: '4B',
        phone: '+91 98765 10001',
      },
    }),
    prisma.user.upsert({
      where: { email: 'rahul.verma@resident.in' },
      update: {},
      create: {
        name: 'Rahul Verma',
        email: 'rahul.verma@resident.in',
        passwordHash: residentHash,
        role: 'RESIDENT',
        apartmentNumber: '2A',
        phone: '+91 98765 10002',
      },
    }),
    prisma.user.upsert({
      where: { email: 'deepa.nair@resident.in' },
      update: {},
      create: {
        name: 'Deepa Nair',
        email: 'deepa.nair@resident.in',
        passwordHash: residentHash,
        role: 'RESIDENT',
        apartmentNumber: '6C',
        phone: '+91 98765 10003',
      },
    }),
    prisma.user.upsert({
      where: { email: 'arjun.kapoor@resident.in' },
      update: {},
      create: {
        name: 'Arjun Kapoor',
        email: 'arjun.kapoor@resident.in',
        passwordHash: residentHash,
        role: 'RESIDENT',
        apartmentNumber: '1D',
        phone: '+91 98765 10004',
      },
    }),
    prisma.user.upsert({
      where: { email: 'meera.pillai@resident.in' },
      update: {},
      create: {
        name: 'Meera Pillai',
        email: 'meera.pillai@resident.in',
        passwordHash: residentHash,
        role: 'RESIDENT',
        apartmentNumber: '3A',
        phone: '+91 98765 10005',
      },
    }),
  ]);

  const [ananya, rahul, deepa, arjun, meera] = residents;

  // ─── Complaints ──────────────────────────────────────────────────────────────
  // Helper: days ago
  const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

  const complaintsData = [
    // TCR-0001: Overdue + High priority (7 days old, Open)
    {
      id: 'TCR-0001',
      residentId: ananya.id,
      category: 'Plumbing',
      description: 'Water leakage from the bathroom ceiling pipe. The dripping has been ongoing for the past few days and water is collecting on the floor tiles. The leakage appears to be coming from the pipe joint above the false ceiling.',
      status: 'OPEN',
      priority: 'HIGH',
      createdAt: daysAgo(7),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: ananya.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(7) },
      ],
    },
    // TCR-0002: Overdue + Medium (5 days old, In Progress)
    {
      id: 'TCR-0002',
      residentId: rahul.id,
      category: 'Electrical',
      description: 'The common corridor lights on the 2nd floor have been flickering for the past week. Two of the tube lights have completely stopped working. This is a safety concern especially at night.',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      createdAt: daysAgo(5),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: rahul.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(5) },
        { previousStatus: 'OPEN', newStatus: 'IN_PROGRESS', actorId: admin1.id, actorRole: 'ADMIN', note: 'Electrician inspection scheduled for tomorrow morning.', timestamp: daysAgo(3) },
      ],
    },
    // TCR-0003: Overdue (4 days old, Open)
    {
      id: 'TCR-0003',
      residentId: deepa.id,
      category: 'Water Supply',
      description: 'No water supply to Block C from 6 AM to 10 AM for the past three days. The overhead tank appears to be empty during morning hours. Residents in Block C are severely affected.',
      status: 'OPEN',
      priority: 'HIGH',
      createdAt: daysAgo(4),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: deepa.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(4) },
      ],
    },
    // TCR-0004: Resolved complaint
    {
      id: 'TCR-0004',
      residentId: arjun.id,
      category: 'Lift / Elevator',
      description: 'The lift on Block D side has been stuck at Floor 3 since yesterday evening. The door does not respond to button presses and the control panel display is blank.',
      status: 'RESOLVED',
      priority: 'HIGH',
      createdAt: daysAgo(10),
      resolvedAt: daysAgo(8),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: arjun.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(10) },
        { previousStatus: 'OPEN', newStatus: 'IN_PROGRESS', actorId: admin1.id, actorRole: 'ADMIN', note: 'AMC vendor contacted. Technician visiting tomorrow.', timestamp: daysAgo(9) },
        { previousStatus: 'IN_PROGRESS', newStatus: 'RESOLVED', actorId: admin2.id, actorRole: 'ADMIN', note: 'Control panel replaced. Lift operational and tested.', timestamp: daysAgo(8) },
      ],
    },
    // TCR-0005: In Progress
    {
      id: 'TCR-0005',
      residentId: meera.id,
      category: 'Security',
      description: 'The main gate intercom system is not working. Visitors cannot connect to individual apartments from the gate, and the CCTV monitor at the security desk shows a black screen.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      createdAt: daysAgo(2),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: meera.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(2) },
        { previousStatus: 'OPEN', newStatus: 'IN_PROGRESS', actorId: admin1.id, actorRole: 'ADMIN', note: 'Security vendor notified. Inspection scheduled for this afternoon.', timestamp: daysAgo(1) },
      ],
    },
    // TCR-0006: Open, Low priority
    {
      id: 'TCR-0006',
      residentId: ananya.id,
      category: 'Cleaning',
      description: 'The common stairwell from Floor 3 to Floor 5 has not been cleaned for over a week. There is accumulated dust on the steps and the handrails. The cleaning schedule does not seem to be followed.',
      status: 'OPEN',
      priority: 'LOW',
      createdAt: daysAgo(1),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: ananya.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(1) },
      ],
    },
    // TCR-0007: Resolved
    {
      id: 'TCR-0007',
      residentId: rahul.id,
      category: 'Parking',
      description: 'An unknown vehicle has been parked in visitor slot P-07 for the past 5 days without a valid parking pass. This is blocking the entrance to the parking bay.',
      status: 'RESOLVED',
      priority: 'MEDIUM',
      createdAt: daysAgo(6),
      resolvedAt: daysAgo(4),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: rahul.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(6) },
        { previousStatus: 'OPEN', newStatus: 'IN_PROGRESS', actorId: admin2.id, actorRole: 'ADMIN', note: 'Security guard verifying vehicle owner. Notice placed on vehicle.', timestamp: daysAgo(5) },
        { previousStatus: 'IN_PROGRESS', newStatus: 'RESOLVED', actorId: admin2.id, actorRole: 'ADMIN', note: 'Vehicle owner identified and asked to vacate. Slot is now clear.', timestamp: daysAgo(4) },
      ],
    },
    // TCR-0008: Recurring water supply (recurring detection trigger)
    {
      id: 'TCR-0008',
      residentId: deepa.id,
      category: 'Water Supply',
      description: 'Water supply interrupted again this morning from 7 AM to 11 AM. This has been happening repeatedly for the past two weeks across Block C.',
      status: 'OPEN',
      priority: 'MEDIUM',
      createdAt: daysAgo(2),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: deepa.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(2) },
      ],
    },
    // TCR-0009: Open
    {
      id: 'TCR-0009',
      residentId: arjun.id,
      category: 'Internet / Network',
      description: 'The society Wi-Fi in the common lounge area has been down since Friday. The router light shows red and no devices can connect. This affects residents who use the lounge for work.',
      status: 'OPEN',
      priority: 'LOW',
      createdAt: daysAgo(0.5),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: arjun.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(0.5) },
      ],
    },
    // TCR-0010: Resolved
    {
      id: 'TCR-0010',
      residentId: meera.id,
      category: 'Plumbing',
      description: 'Kitchen sink tap dripping constantly. The washer appears to have worn out. Minor but wasteful.',
      status: 'RESOLVED',
      priority: 'LOW',
      createdAt: daysAgo(12),
      resolvedAt: daysAgo(10),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: meera.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(12) },
        { previousStatus: 'OPEN', newStatus: 'IN_PROGRESS', actorId: admin1.id, actorRole: 'ADMIN', note: 'Plumber assigned for tomorrow morning visit.', timestamp: daysAgo(11) },
        { previousStatus: 'IN_PROGRESS', newStatus: 'RESOLVED', actorId: admin1.id, actorRole: 'ADMIN', note: 'Washer replaced, tap functioning correctly.', timestamp: daysAgo(10) },
      ],
    },
    // TCR-0011: In Progress
    {
      id: 'TCR-0011',
      residentId: rahul.id,
      category: 'Common Area',
      description: 'The rooftop garden area has a broken bench and some of the planters are damaged. The water sprinkler system in the garden is also not functioning, causing plants to dry out.',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      createdAt: daysAgo(3),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: rahul.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(3) },
        { previousStatus: 'OPEN', newStatus: 'IN_PROGRESS', actorId: admin2.id, actorRole: 'ADMIN', note: 'Maintenance team will assess and repair this week.', timestamp: daysAgo(2) },
      ],
    },
    // TCR-0012: Water supply (recurring)
    {
      id: 'TCR-0012',
      residentId: arjun.id,
      category: 'Water Supply',
      description: 'Morning water supply disruption continues. No water from 6:30 to 10:30 AM today. Tank appears to run dry by 6 AM.',
      status: 'OPEN',
      priority: 'HIGH',
      createdAt: daysAgo(1),
      history: [
        { previousStatus: null, newStatus: 'OPEN', actorId: arjun.id, actorRole: 'RESIDENT', note: 'Complaint submitted', timestamp: daysAgo(1) },
      ],
    },
  ];

  for (const data of complaintsData) {
    const { history, ...complaintData } = data;
    await prisma.complaint.upsert({
      where: { id: data.id },
      update: {},
      create: complaintData,
    });

    for (const h of history) {
      const existing = await prisma.complaintHistory.findFirst({
        where: { complaintId: data.id, newStatus: h.newStatus, actorId: h.actorId },
      });
      if (!existing) {
        await prisma.complaintHistory.create({ data: { complaintId: data.id, ...h } });
      }
    }
  }

  // ─── Notices ──────────────────────────────────────────────────────────────────
  const notices = [
    {
      title: 'Annual Water Tank Cleaning — Block B & C',
      content: 'Please note that the overhead water tanks for Block B and Block C will be cleaned on 26 August 2026 (Wednesday).\n\nWater supply to these blocks will be suspended between 9:00 AM and 2:00 PM. Residents are advised to store sufficient water the previous evening.\n\nWe regret the inconvenience and thank you for your cooperation.',
      important: true,
      createdBy: admin1.id,
      createdAt: daysAgo(1),
    },
    {
      title: 'Society Annual General Meeting — September 2026',
      content: 'The Annual General Meeting of residents will be held on 14 September 2026 at 6:30 PM in the Community Hall, Ground Floor.\n\nAgenda items include the annual maintenance budget review, election of the new society committee, and discussion of pending infrastructure improvements.\n\nAll flat owners are requested to attend. A proxy form will be provided for those unable to attend in person.',
      important: true,
      createdBy: admin1.id,
      createdAt: daysAgo(3),
    },
    {
      title: 'Reminder: Visitor Parking Passes',
      content: 'Residents are reminded that all visitors must obtain a visitor parking pass from the security desk before parking within the society premises.\n\nUnauthorized vehicles will be towed at the owner\'s expense. Please inform your visitors of this policy.',
      important: false,
      createdBy: admin2.id,
      createdAt: daysAgo(5),
    },
    {
      title: 'Gym Timings Update',
      content: 'The society gym timings have been revised from 1 September 2026. New timings are 5:30 AM to 10:00 PM on weekdays and 6:00 AM to 9:00 PM on weekends and public holidays.\n\nResidents are requested to book slots via the facility management desk to avoid overcrowding.',
      important: false,
      createdBy: admin2.id,
      createdAt: daysAgo(7),
    },
    {
      title: 'Fire Safety Drill — 30 August 2026',
      content: 'A mandatory fire safety drill will be conducted on 30 August 2026 at 10:00 AM. All residents are required to participate.\n\nThe fire alarm will sound at 10:00 AM. Please follow emergency exit signs and assemble at the designated muster point in the parking area. The drill will last approximately 20 minutes.',
      important: false,
      createdBy: admin1.id,
      createdAt: daysAgo(2),
    },
  ];

  for (const notice of notices) {
    const existing = await prisma.notice.findFirst({ where: { title: notice.title } });
    if (!existing) {
      await prisma.notice.create({ data: notice });
    }
  }

  console.log('Seed complete.');
  console.log('\nDemo credentials:');
  console.log('  Admin:    admin@thecommonroom.in / admin123');
  console.log('  Admin:    ops@thecommonroom.in / admin123');
  console.log('  Resident: ananya.iyer@resident.in / resident123');
  console.log('  Resident: rahul.verma@resident.in / resident123');
  console.log('  Resident: deepa.nair@resident.in / resident123');
  console.log('  Resident: arjun.kapoor@resident.in / resident123');
  console.log('  Resident: meera.pillai@resident.in / resident123');
}

seed()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
