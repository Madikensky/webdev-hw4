module.exports = class AuthLeasesWatchlist1796000000000 {
    name = 'AuthLeasesWatchlist1796000000000'

    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE "users" ("id" SERIAL NOT NULL, "username" character varying(30) NOT NULL, "email" character varying(255) NOT NULL, "password_hash" character varying(100) NOT NULL, "full_name" character varying(100), "token_version" integer NOT NULL DEFAULT 0, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_users_email" UNIQUE ("email"), CONSTRAINT "PK_users" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_users_username_lower" ON "users" (LOWER("username"))`);

        await queryRunner.query(`CREATE TABLE "site_leases" ("id" SERIAL NOT NULL, "site_id" integer NOT NULL, "landlord" character varying(150) NOT NULL, "monthly_rent" integer NOT NULL, "start_date" date NOT NULL, "end_date" date, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_site_leases_site" UNIQUE ("site_id"), CONSTRAINT "CHK_site_leases_rent" CHECK ("monthly_rent" >= 0), CONSTRAINT "CHK_site_leases_dates" CHECK ("end_date" IS NULL OR "end_date" >= "start_date"), CONSTRAINT "PK_site_leases" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "site_leases" ADD CONSTRAINT "FK_site_leases_site" FOREIGN KEY ("site_id") REFERENCES "sites"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);

        await queryRunner.query(`CREATE TABLE "site_watchers" ("user_id" integer NOT NULL, "site_id" integer NOT NULL, CONSTRAINT "PK_site_watchers" PRIMARY KEY ("user_id", "site_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_site_watchers_site" ON "site_watchers" ("site_id")`);
        await queryRunner.query(`ALTER TABLE "site_watchers" ADD CONSTRAINT "FK_site_watchers_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "site_watchers" ADD CONSTRAINT "FK_site_watchers_site" FOREIGN KEY ("site_id") REFERENCES "sites"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE "site_watchers"`);
        await queryRunner.query(`DROP TABLE "site_leases"`);
        await queryRunner.query(`DROP TABLE "users"`);
    }
}
