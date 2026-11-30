const { AppDataSource } = require('./data-source');
const City = require('./entities/City');
const Site = require('./entities/Site');
const Equipment = require('./entities/Equipment');
const Inspection = require('./entities/Inspection');
const SiteLease = require('./entities/SiteLease');
const User = require('./entities/User');
const { hashPassword } = require('./utils/auth');

/** Every seeded user can log in with this password. */
const SEED_PASSWORD = 'password123';

async function insertSampleData() {
  const repo = (entity) => AppDataSource.getRepository(entity);

  const cities = await repo(City).save([
    { name: 'Almaty', region: 'Almaty' },
    { name: 'Astana', region: 'Akmola' },
    { name: 'Shymkent', region: 'Turkistan' },
    { name: 'Karaganda', region: 'Karaganda' },
    { name: 'Aktobe', region: 'Aktobe' },
    { name: 'Pavlodar', region: 'Pavlodar' },
    { name: 'Oskemen', region: 'East Kazakhstan' },
    { name: 'Atyrau', region: 'Atyrau' },
    { name: 'Kostanay', region: 'Kostanay' },
    { name: 'Taraz', region: 'Zhambyl' },
  ]);
  const c = Object.fromEntries(cities.map((x) => [x.name, x.id]));

  const sites = await repo(Site).save([
    { name: 'Central Tower', address: '12 Abay Ave', cityId: c.Almaty, status: 'active' },
    { name: 'North Plant', address: '5 Lenin St', cityId: c.Astana, status: 'active' },
    { name: 'Southern Hub', address: '41 Tauke Khan Ave', cityId: c.Shymkent, status: 'under_construction' },
    { name: 'Old Depot', address: '7 Zhandosov St', cityId: c.Almaty, status: 'decommissioned' },
    { name: 'Roof Antenna 17', address: null, cityId: null, status: 'inactive' },
    { name: 'Medeu Ridge Mast', address: '77 Al-Farabi Ave', cityId: c.Almaty, status: 'active' },
    { name: 'Esil Riverside Rooftop', address: '24 Kabanbay Batyr Ave', cityId: c.Astana, status: 'active' },
    { name: 'Karaganda Mine Shaft 4', address: '3 Bukhar Zhyrau Ave', cityId: c.Karaganda, status: 'active' },
    { name: 'Aktobe Rail Junction', address: '3 Abulkhair Khan Ave', cityId: c.Aktobe, status: 'active' },
    { name: 'Pavlodar Grain Terminal', address: '15 Toraigyrov St', cityId: c.Pavlodar, status: 'inactive' },
    { name: 'Ulba Hill Repeater', address: '2 Ulba Rd', cityId: c.Oskemen, status: 'active' },
    { name: 'Atyrau Refinery Gate', address: '9 Satpayev Ave', cityId: c.Atyrau, status: 'under_construction' },
    { name: 'Kostanay Market Tower', address: '40 Baitursynov St', cityId: c.Kostanay, status: 'active' },
    { name: 'Taraz Old Town Relay', address: '18 Tole Bi St', cityId: c.Taraz, status: 'active' },
  ]);
  const [tower, plant, hub, depot, , medeu, esil, mine, rail, grain, ulba, refinery, market, taraz] =
    sites.map((s) => s.id);

  const equipment = await repo(Equipment).save([
    { siteId: tower, type: 'antenna', model: 'Huawei AAU5613', serialNumber: 'HW-AAU-0001', status: 'working', installedAt: '2025-03-12' },
    { siteId: tower, type: 'router', model: 'Cisco ASR 920', serialNumber: 'CS-ASR-0042', status: 'faulty', installedAt: '2024-11-02' },
    { siteId: tower, type: 'battery', model: 'Narada 48V 200Ah', serialNumber: 'NR-BAT-0310', status: 'working', installedAt: '2025-06-20' },
    { siteId: plant, type: 'switch', model: 'Juniper EX4300', serialNumber: 'JN-EX-0007', status: 'working', installedAt: '2023-09-15' },
    { siteId: plant, type: 'power_unit', model: 'Eltek Flatpack2', serialNumber: 'EL-FP-0120', status: 'working', installedAt: null },
    { siteId: hub, type: 'antenna', model: 'Ericsson AIR 3268', serialNumber: 'ER-AIR-0555', status: 'working', installedAt: '2026-09-30' },
    { siteId: depot, type: 'router', model: 'Cisco ISR 4331', serialNumber: 'CS-ISR-0911', status: 'decommissioned', installedAt: '2019-04-01' },
    { siteId: medeu, type: 'antenna', model: 'Nokia AirScale AEQE', serialNumber: 'NK-AEQ-0203', status: 'working', installedAt: '2025-08-19' },
    { siteId: medeu, type: 'power_unit', model: 'Delta DPR 3000', serialNumber: 'DL-DPR-0044', status: 'faulty', installedAt: '2024-02-27' },
    { siteId: esil, type: 'antenna', model: 'Huawei AAU5639', serialNumber: 'HW-AAU-0118', status: 'working', installedAt: '2026-01-14' },
    { siteId: esil, type: 'switch', model: 'Cisco Catalyst 9300', serialNumber: 'CS-CAT-0560', status: 'working', installedAt: '2026-01-14' },
    { siteId: mine, type: 'router', model: 'MikroTik CCR2004', serialNumber: 'MT-CCR-0077', status: 'working', installedAt: '2025-05-05' },
    { siteId: mine, type: 'battery', model: 'Vision 6FM200', serialNumber: 'VS-BAT-1290', status: 'faulty', installedAt: '2022-12-12' },
    { siteId: rail, type: 'antenna', model: 'Ericsson AIR 6449', serialNumber: 'ER-AIR-0790', status: 'working', installedAt: '2025-10-03' },
    { siteId: rail, type: 'power_unit', model: 'Eltek Flatpack2', serialNumber: 'EL-FP-0187', status: 'working', installedAt: '2025-10-03' },
    { siteId: grain, type: 'switch', model: 'Huawei S5735', serialNumber: 'HW-S57-0331', status: 'working', installedAt: '2023-07-21' },
    { siteId: ulba, type: 'antenna', model: 'Nokia AirScale AHEGA', serialNumber: 'NK-AHE-0012', status: 'working', installedAt: '2024-06-30' },
    { siteId: refinery, type: 'other', model: 'Generic cabinet cooler', serialNumber: 'GN-CLR-0003', status: 'working', installedAt: null },
    { siteId: market, type: 'router', model: 'Juniper ACX710', serialNumber: 'JN-ACX-0450', status: 'working', installedAt: '2026-03-08' },
    { siteId: taraz, type: 'battery', model: 'Narada 48V 150Ah', serialNumber: 'NR-BAT-0412', status: 'working', installedAt: '2025-12-01' },
  ]);

  const inspections = await repo(Inspection).save([
    { siteId: tower, inspector: 'Aigerim S.', inspectedAt: '2026-08-14', result: 'passed', notes: 'All systems normal.' },
    { siteId: tower, inspector: 'Daniyar K.', inspectedAt: '2026-10-20', result: 'needs_attention', notes: 'Router fans are noisy; replacement scheduled.' },
    { siteId: plant, inspector: 'Aigerim S.', inspectedAt: '2026-10-05', result: 'passed', notes: null },
    { siteId: hub, inspector: 'Timur B.', inspectedAt: '2026-10-28', result: 'failed', notes: 'Grounding does not meet requirements.' },
    { siteId: medeu, inspector: 'Madina O.', inspectedAt: '2026-11-03', result: 'needs_attention', notes: 'Rectifier module alarms intermittently.' },
    { siteId: esil, inspector: 'Yerlan T.', inspectedAt: '2026-09-22', result: 'passed', notes: 'New rooftop mount looks good.' },
    { siteId: esil, inspector: 'Aigerim S.', inspectedAt: '2026-11-18', result: 'passed', notes: null },
    { siteId: mine, inspector: 'Nurlan A.', inspectedAt: '2026-10-11', result: 'failed', notes: 'Battery bank swollen, isolate and replace.' },
    { siteId: rail, inspector: 'Saule M.', inspectedAt: '2026-11-07', result: 'passed', notes: 'Vibration dampers intact.' },
    { siteId: grain, inspector: 'Timur B.', inspectedAt: '2026-06-30', result: 'needs_attention', notes: 'Site idle; check fence and access road.' },
    { siteId: ulba, inspector: 'Asel R.', inspectedAt: '2026-09-09', result: 'passed', notes: null },
    { siteId: ulba, inspector: 'Asel R.', inspectedAt: '2026-11-25', result: 'passed', notes: 'Snow load within limits.' },
    { siteId: refinery, inspector: 'Bolat Zh.', inspectedAt: '2026-11-12', result: 'needs_attention', notes: 'Foundation curing, recheck in two weeks.' },
    { siteId: market, inspector: 'Saule M.', inspectedAt: '2026-10-29', result: 'passed', notes: null },
    { siteId: taraz, inspector: 'Daniyar K.', inspectedAt: '2026-11-20', result: 'passed', notes: 'Battery backup tested for 4h.' },
  ]);

  const leases = await repo(SiteLease).save([
    { siteId: tower, landlord: 'Abay Business Center LLP', monthlyRent: 450000, startDate: '2022-01-01', endDate: '2027-12-31' },
    { siteId: plant, landlord: 'North Industrial Park JSC', monthlyRent: 320000, startDate: '2021-06-01', endDate: '2026-05-31' },
    { siteId: hub, landlord: 'Shymkent City Akimat', monthlyRent: 280000, startDate: '2026-07-01', endDate: null },
    { siteId: medeu, landlord: 'Medeu Resort LLP', monthlyRent: 600000, startDate: '2024-03-01', endDate: '2029-02-28' },
    { siteId: esil, landlord: 'Esil Towers Residential Complex', monthlyRent: 390000, startDate: '2025-12-01', endDate: '2030-11-30' },
    { siteId: mine, landlord: 'Karaganda Coal Company', monthlyRent: 150000, startDate: '2020-01-01', endDate: null },
    { siteId: rail, landlord: 'KTZ Express', monthlyRent: 210000, startDate: '2025-09-01', endDate: '2028-08-31' },
    { siteId: grain, landlord: 'Pavlodar Grain Holding', monthlyRent: 95000, startDate: '2019-05-01', endDate: '2027-04-30' },
    { siteId: ulba, landlord: 'Oskemen Forestry Department', monthlyRent: 120000, startDate: '2023-04-15', endDate: null },
    { siteId: market, landlord: 'Kostanay Central Market', monthlyRent: 260000, startDate: '2026-02-01', endDate: '2031-01-31' },
    { siteId: taraz, landlord: 'Tole Bi Heritage Trust', monthlyRent: 175000, startDate: '2025-11-01', endDate: '2028-10-31' },
  ]);

  const passwordHash = await hashPassword(SEED_PASSWORD);
  const users = await repo(User).save(
    [
      ['demo', 'demo@example.com', 'Demo User'],
      ['aigerim', 'aigerim@example.com', 'Aigerim Sadykova'],
      ['daniyar', 'daniyar@example.com', 'Daniyar Kassymov'],
      ['timur', 'timur@example.com', 'Timur Bekov'],
      ['madina', 'madina@example.com', 'Madina Omarova'],
      ['yerlan', 'yerlan@example.com', 'Yerlan Tulegenov'],
      ['nurlan', 'nurlan@example.com', 'Nurlan Abenov'],
      ['saule', 'saule@example.com', 'Saule Mukanova'],
      ['asel', 'asel@example.com', 'Asel Rakhimova'],
      ['bolat', 'bolat@example.com', 'Bolat Zhaksybekov'],
    ].map(([username, email, fullName]) => ({ username, email, fullName, passwordHash }))
  );
  const [demo, aigerim, daniyar, timur, madina, yerlan, nurlan, saule, asel, bolat] = users.map((u) => u.id);

  const watches = [
    [demo, tower], [demo, medeu], [demo, mine], [demo, esil],
    [aigerim, tower], [aigerim, plant], [aigerim, esil],
    [daniyar, tower], [daniyar, taraz],
    [timur, hub], [timur, grain],
    [madina, medeu],
    [yerlan, esil],
    [nurlan, mine],
    [saule, rail], [saule, market],
    [asel, ulba],
    [bolat, refinery],
  ];
  await AppDataSource.query(
    `INSERT INTO site_watchers (user_id, site_id)
     SELECT * FROM UNNEST($1::int[], $2::int[])`,
    [watches.map((w) => w[0]), watches.map((w) => w[1])]
  );

  return {
    cities: cities.length,
    sites: sites.length,
    equipment: equipment.length,
    inspections: inspections.length,
    leases: leases.length,
    users: users.length,
    watchlistEntries: watches.length,
  };
}

async function seedIfEmpty() {
  const counts = await Promise.all([City, Site, User].map((e) => AppDataSource.getRepository(e).count()));
  if (counts.some((n) => n > 0)) return false;
  const inserted = await insertSampleData();
  console.log('Seeded sample data:', inserted, `(user password: ${SEED_PASSWORD})`);
  return true;
}

async function resetAndSeed() {
  await AppDataSource.query(
    'TRUNCATE TABLE site_watchers, site_leases, users, inspections, equipment, sites, cities RESTART IDENTITY CASCADE'
  );
  const counts = await insertSampleData();
  console.log('Database reset. Seeded sample data:', counts);
}

module.exports = { seedIfEmpty, resetAndSeed };

if (require.main === module) {
  (async () => {
    await AppDataSource.initialize();
    await AppDataSource.runMigrations();
    await resetAndSeed();
    await AppDataSource.destroy();
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
