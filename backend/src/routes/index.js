const express = require('express');
const citiesRouter = require('./cities');
const sitesRouter = require('./sites');
const equipmentRouter = require('./equipment');
const inspectionsRouter = require('./inspections');
const statsRouter = require('./stats');
const leasesRouter = require('./leases');
const authRouter = require('./auth');
const meRouter = require('./me');
const { requireAuthForWrites } = require('../middleware/auth');

const router = express.Router();

// signup/login are public; /me routes check the token themselves
router.use('/auth', authRouter);
router.use('/me', meRouter);

// everything below: GET is public, POST/PUT/PATCH/DELETE need a valid JWT
router.use(requireAuthForWrites);

router.use('/cities', citiesRouter);
router.use('/sites', sitesRouter);
router.use('/equipment', equipmentRouter);
router.use('/inspections', inspectionsRouter);
router.use('/stats', statsRouter);
router.use('/leases', leasesRouter);

module.exports = router;
