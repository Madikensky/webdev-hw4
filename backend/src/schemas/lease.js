const { z } = require('zod');
const { positiveInt, dateOnly, requiredString, paginationShape } = require('./common');

const leaseShape = {
  landlord: requiredString(150),
  monthlyRent: z.number().int().min(0).max(2147483647),
  startDate: dateOnly,
  endDate: dateOnly.nullable().optional(),
};

const datesInOrder = (b) => !b.endDate || !b.startDate || b.endDate >= b.startDate;
const datesMessage = { path: ['endDate'], message: 'must not be earlier than startDate' };

const createLease = z.object({ siteId: positiveInt, ...leaseShape }).strict().refine(datesInOrder, datesMessage);

const leaseBody = z.object(leaseShape).strict().refine(datesInOrder, datesMessage);

const updateLease = z.object(leaseShape).partial().strict().refine(datesInOrder, datesMessage);

const listLeases = z.object({ ...paginationShape('ASC') }).strict();

module.exports = { createLease, leaseBody, updateLease, listLeases };
