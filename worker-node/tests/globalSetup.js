const { execFileSync } = require('node:child_process');

const TEST_DB_PREFIX = 'newsnexus_test_';

module.exports = async () => {
  process.env.PG_HOST = process.env.PG_HOST || 'localhost';
  process.env.PG_PORT = process.env.PG_PORT || '5432';
  process.env.PG_DATABASE = process.env.PG_DATABASE || 'newsnexus_test_worker_node';
  process.env.PG_USER = process.env.PG_USER || 'newsnexus_boot';
  process.env.PG_PASSWORD = process.env.PG_PASSWORD || '';
  process.env.PGHOST = process.env.PG_HOST;
  process.env.PGPORT = process.env.PG_PORT;
  process.env.PGUSER = process.env.PG_USER;
  process.env.PGDATABASE = 'postgres';
  process.env.PGPASSWORD = process.env.PG_PASSWORD;

  // This setup drops and recreates PG_DATABASE. Refuse anything that is not a
  // test database, so an exported PG_DATABASE=newsnexus_prod cannot be deleted.
  if (!process.env.PG_DATABASE.startsWith(TEST_DB_PREFIX)) {
    throw new Error(
      `Refusing to drop PG_DATABASE="${process.env.PG_DATABASE}": test databases must start with "${TEST_DB_PREFIX}".`,
    );
  }

  execFileSync('dropdb', ['--if-exists', process.env.PG_DATABASE], { env: process.env });
  execFileSync('createdb', [process.env.PG_DATABASE], { env: process.env });

  const db = require('@newsnexus/db-models');
  db.initModels();
  await db.sequelize.sync();
  await db.sequelize.close();
};
