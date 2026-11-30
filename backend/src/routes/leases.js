const express = require('express');
const { AppDataSource } = require('../data-source');
const SiteLease = require('../entities/SiteLease');
const Site = require('../entities/Site');
const { validateBody, validateQuery } = require('../middleware/validate');
const { createLease, leaseBody, updateLease, listLeases } = require('../schemas/lease');
const { HttpError, parseId } = require('../utils/httpError');

const router = express.Router();
const repo = () => AppDataSource.getRepository(SiteLease);

const meta = (q, total) => ({ page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) });

const baseQuery = () =>
  repo().createQueryBuilder('l').leftJoin('l.site', 'site').addSelect(['site.id', 'site.name']);

async function getOr404(id) {
  const lease = await baseQuery().where('l.id = :id', { id }).getOne();
  if (!lease) throw HttpError.notFound('Lease', id);
  return lease;
}

/** A PATCH may change only one of the dates, so check the order against the stored row too. */
function assertDatesInOrder(startDate, endDate) {
  if (endDate && startDate && endDate < startDate) {
    throw HttpError.validation([{ field: 'endDate', messages: ['must not be earlier than startDate'] }]);
  }
}

router.get('/', validateQuery(listLeases), async (req, res) => {
  const q = res.locals.query;
  const [data, total] = await baseQuery()
    .orderBy('l.id', q.order)
    .skip((q.page - 1) * q.limit)
    .take(q.limit)
    .getManyAndCount();
  res.json({ data, meta: meta(q, total) });
});

router.get('/:id', async (req, res) => {
  res.json(await getOr404(parseId(req.params.id)));
});

router.post('/', validateBody(createLease), async (req, res) => {
  const { siteId, landlord, monthlyRent, startDate, endDate } = req.body;
  if (!(await AppDataSource.getRepository(Site).existsBy({ id: siteId }))) {
    throw HttpError.badRequest(`Site with id ${siteId} does not exist`, [
      { field: 'siteId', messages: [`site ${siteId} not found`] },
    ]);
  }
  const existing = await repo().findOneBy({ siteId });
  if (existing) {
    throw HttpError.conflict(`Site ${siteId} already has a lease (id ${existing.id}). Update or delete it instead.`);
  }
  const saved = await repo().save(
    repo().create({ siteId, landlord, monthlyRent, startDate, endDate: endDate ?? null })
  );
  res.status(201).location(`/api/leases/${saved.id}`).json(await getOr404(saved.id));
});

router.put('/:id', validateBody(leaseBody), async (req, res) => {
  const id = parseId(req.params.id);
  await getOr404(id);
  const { landlord, monthlyRent, startDate, endDate } = req.body;
  await repo().update(id, { landlord, monthlyRent, startDate, endDate: endDate ?? null });
  res.json(await getOr404(id));
});

router.patch('/:id', validateBody(updateLease, { requireAny: true }), async (req, res) => {
  const id = parseId(req.params.id);
  const current = await getOr404(id);
  assertDatesInOrder(
    req.body.startDate ?? current.startDate,
    req.body.endDate !== undefined ? req.body.endDate : current.endDate
  );
  await repo().update(id, req.body);
  res.json(await getOr404(id));
});

router.delete('/:id', async (req, res) => {
  const result = await repo().delete(parseId(req.params.id));
  if (!result.affected) throw HttpError.notFound('Lease', req.params.id);
  res.status(204).send();
});

module.exports = router;
