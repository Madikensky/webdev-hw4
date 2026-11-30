const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'SiteLease',
  tableName: 'site_leases',
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    siteId: { name: 'site_id', type: 'int', unique: true },
    landlord: { type: 'varchar', length: 150 },
    // whole tenge (KZT) per month
    monthlyRent: { name: 'monthly_rent', type: 'int' },
    startDate: { name: 'start_date', type: 'date' },
    endDate: { name: 'end_date', type: 'date', nullable: true },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamptz', updateDate: true },
  },
  relations: {
    // one-to-one: a site has at most one land/rooftop lease contract
    site: {
      type: 'one-to-one',
      target: 'Site',
      joinColumn: { name: 'site_id' },
      nullable: false,
      onDelete: 'CASCADE',
      inverseSide: 'lease',
    },
  },
});
