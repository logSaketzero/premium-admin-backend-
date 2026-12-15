const assert = require('assert');

const databasePath = require.resolve('../config/database');
const sites = [
  { id: 7, site_name: 'MY99 EXCHANGE ', site_link: 'https://old.example', site_info: 'Old info' },
  { id: 9, site_name: 'OTHER EXCHANGE', site_link: 'https://other.example', site_info: 'Other info' },
];

let duplicateQueries = 0;

require.cache[databasePath] = {
  id: databasePath,
  filename: databasePath,
  loaded: true,
  exports: {
    query: async (sql, params) => {
      if (sql.includes('SELECT id, site_name, site_link, site_logo, site_info, status')) {
        const site = sites.find((item) => item.id === Number(params[0]));
        return [[site || null].filter(Boolean)];
      }

      if (sql.includes('LOWER(TRIM(site_name))')) {
        duplicateQueries += 1;
        const [name, excludedId] = params;
        const site = sites.find((item) =>
          item.site_name.trim().toLowerCase() === String(name).trim().toLowerCase() &&
          item.id !== Number(excludedId)
        );
        return [[site ? { id: site.id } : null].filter(Boolean)];
      }

      if (sql.startsWith('UPDATE tbl_demo_sites SET')) {
        const id = Number(params.at(-1));
        const site = sites.find((item) => item.id === id);
        if (!site) return [{ affectedRows: 0 }];
        site.site_name = params[0];
        site.site_link = params[1];
        site.site_info = params[2];
        return [{ affectedRows: 1 }];
      }

      throw new Error(`Unexpected query: ${sql}`);
    },
  },
};

const demoidsService = require('../services/demoidsService');

(async () => {
  // Integration: service -> model -> database adapter. The stored name has a trailing space.
  const sameSiteUpdate = await demoidsService.updateDemoSite(7, {
    site_name: 'MY99 EXCHANGE',
    site_link: 'https://new.example',
    site_info: 'Updated info',
  });
  assert.equal(sameSiteUpdate.success, true);
  assert.equal(duplicateQueries, 0, 'same site must not be checked as a duplicate');

  // Unit/validation behavior: another active site with the requested name must still be blocked.
  const duplicateNameUpdate = await demoidsService.updateDemoSite(7, {
    site_name: 'OTHER EXCHANGE',
    site_link: 'https://new.example',
    site_info: 'Updated info',
  });
  assert.equal(duplicateNameUpdate.success, false);
  assert.equal(duplicateNameUpdate.message, 'Site already exists with this name!');
  assert.equal(duplicateQueries, 1);

  console.log('PASS: Demo Site duplicate validation unit and service-model integration checks');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
