const express = require('express');
const { z } = require('zod');
const { AppDataSource } = require('../data-source');
const Site = require('../entities/Site');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { positiveInt } = require('../schemas/common');
const { HttpError, parseId } = require('../utils/httpError');
const { withStats, getSiteOr404 } = require('./sites');

// The current user's watchlist: the many-to-many link between users and sites.
const router = express.Router();
router.use(requireAuth);

const addToWatchlist = z.object({ siteId: positiveInt }).strict();

router.get('/watchlist', async (req, res) => {
  const list = await AppDataSource.getRepository(Site)
    .createQueryBuilder('site')
    .innerJoin('site_watchers', 'w', 'w.site_id = site.id AND w.user_id = :userId', { userId: req.user.id })
    .leftJoinAndSelect('site.city', 'city')
    .orderBy('site.name', 'ASC')
    .addOrderBy('site.id', 'ASC')
    .getMany();
  res.json({ data: await withStats(list) });
});

router.post('/watchlist', validateBody(addToWatchlist), async (req, res) => {
  const { siteId } = req.body;
  if (!(await AppDataSource.getRepository(Site).existsBy({ id: siteId }))) {
    throw HttpError.badRequest(`Site with id ${siteId} does not exist`, [
      { field: 'siteId', messages: [`site ${siteId} not found`] },
    ]);
  }
  const inserted = await AppDataSource.query(
    `INSERT INTO site_watchers (user_id, site_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING RETURNING site_id`,
    [req.user.id, siteId]
  );
  // 201 when newly added, 200 when it was already on the watchlist
  res.status(inserted.length ? 201 : 200).json(await getSiteOr404(siteId));
});

router.delete('/watchlist/:siteId', async (req, res) => {
  const siteId = parseId(req.params.siteId, 'siteId');
  const [, affected] = await AppDataSource.query(
    'DELETE FROM site_watchers WHERE user_id = $1 AND site_id = $2',
    [req.user.id, siteId]
  );
  if (!affected) throw HttpError.notFound(`Site ${siteId} on your watchlist`);
  res.status(204).send();
});

module.exports = router;
