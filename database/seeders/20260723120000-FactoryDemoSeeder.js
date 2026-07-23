'use strict';
const bcrypt = require('bcrypt');

/**
 * Seeds demo Factories together with every relation of the Factory model:
 *  - User (owner)            -> Factory.belongsTo(User)      + UserProfiles / UserAuthProviders
 *  - Plan                    -> Factory.belongsTo(Plan)
 *  - Industry                -> Factory.belongsTo(Industry)  (uses industries from the IndustrySeeder)
 *  - Files (logo / banner)   -> Factory.belongsTo(Files)
 *  - FactoryGalleries        -> Factory.belongsToMany(Files) (gallery_images)
 *  - Certificates            -> Factory.hasMany(Certificate)
 *  - FactoryReviews          -> Factory.hasMany(Reviews)     (with extra reviewer users)
 *  - Products                -> Product.belongsTo(Factory)   (uses categories from the CategorySeeder)
 *  - QuoteRequests           -> Factory.hasMany(QuoteRequest)
 *  - RequestResponses        -> Factory.hasMany(RequestResponse)
 *
 * All rows use the deterministic UUID prefix "dfac" so the seeder can be
 * reverted cleanly without touching real data.
 */

// deterministic demo UUIDs: dfac<block>-0000-4000-a000-<n>
const demoId = (block, n) => `dfac${block}-0000-4000-a000-${String(n).padStart(12, '0')}`;
const DEMO_EMAIL_DOMAIN = 'prodex-demo.com';
const now = () => new Date();

const PLAN_ID = demoId('0009', 1);

const FACTORIES = [
  {
    name_en: 'Cairo Steel Works',
    name_ar: 'مصنع القاهرة للصلب',
    info_en: 'Leading manufacturer of steel structures, beams, and metal fabrication with 20 years of experience.',
    info_ar: 'شركة رائدة في تصنيع الهياكل الفولاذية والكمرات وتشكيل المعادن بخبرة 20 عامًا.',
    address: '12 Industrial Zone, Helwan, Cairo',
    coordinates: '29.8500,31.3333',
    owner: { f_name: 'Omar', l_name: 'Hassan', phone: '01011111111' },
  },
  {
    name_en: 'Alexandria Textile Mills',
    name_ar: 'مطاحن الإسكندرية للنسيج',
    info_en: 'Producer of high-quality cotton fabrics, garments, and home textiles for local and export markets.',
    info_ar: 'منتج أقمشة قطنية وملابس ومنسوجات منزلية عالية الجودة للأسواق المحلية والتصدير.',
    address: '45 Borg El Arab Industrial City, Alexandria',
    coordinates: '30.9188,29.5992',
    owner: { f_name: 'Salma', l_name: 'Ibrahim', phone: '01022222222' },
  },
  {
    name_en: 'Delta Plastics Industries',
    name_ar: 'صناعات الدلتا للبلاستيك',
    info_en: 'Injection molding and plastic packaging solutions for food, medical, and consumer products.',
    info_ar: 'حلول القولبة بالحقن والتعبئة البلاستيكية للمنتجات الغذائية والطبية والاستهلاكية.',
    address: '8 First Industrial Zone, 10th of Ramadan City',
    coordinates: '30.2965,31.7418',
    owner: { f_name: 'Youssef', l_name: 'Nasser', phone: '01033333333' },
  },
];

const REVIEWERS = [
  { f_name: 'Nour', l_name: 'ElDin', phone: '01044444444' },
  { f_name: 'Mariam', l_name: 'Adel', phone: '01055555555' },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const { sequelize } = queryInterface;
    const SELECT = { type: sequelize.QueryTypes.SELECT };

    // ---- prerequisites: roles / industries / categories must already be seeded ----
    const roles = await sequelize.query(
      `SELECT id, name_en FROM "Roles" WHERE name_en IN ('factory', 'company')`,
      SELECT
    );
    const factoryRole = roles.find((r) => r.name_en === 'factory');
    const companyRole = roles.find((r) => r.name_en === 'company');
    if (!factoryRole) {
      throw new Error('FactoryDemoSeeder: "factory" role not found. Run the role seeder first.');
    }

    const industries = await sequelize.query(
      `SELECT id FROM "Industries" WHERE "deletedAt" IS NULL ORDER BY "name_en" LIMIT ${FACTORIES.length}`,
      SELECT
    );
    const categories = await sequelize.query(
      `SELECT id, industry_id FROM "Categories" WHERE "deletedAt" IS NULL`,
      SELECT
    );

    const password = bcrypt.hashSync('Password123!@#', 10);

    // ---- plan (Factory.belongsTo Plan) ----
    await queryInterface.bulkInsert('Plans', [{
      id: PLAN_ID,
      name_en: 'Factory Starter Plan',
      name_ar: 'خطة المصنع المبدئية',
      description_en: 'Starter subscription plan for demo factories.',
      description_ar: 'خطة اشتراك مبدئية للمصانع التجريبية.',
      type: 'monthly',
      availability_type: 'factory',
      price: 49.99,
      createdAt: now(),
      updatedAt: now(),
    }]);

    // ---- users: one owner per factory + reviewers (Factory.belongsTo User) ----
    const users = [];
    const profiles = [];
    const authProviders = [];
    const addUser = (id, person, email, roleId) => {
      users.push({
        id,
        f_name: person.f_name,
        l_name: person.l_name,
        email,
        phone: person.phone,
        password,
        role_id: roleId,
        status: 'active',
        preferred_language: 'en',
        email_verified_at: now(),
        phone_verified_at: now(),
        createdAt: now(),
        updatedAt: now(),
      });
      profiles.push({
        id: demoId('0010', profiles.length + 1),
        user_id: id,
        country: 'Egypt',
        createdAt: now(),
        updatedAt: now(),
      });
      authProviders.push({
        id: demoId('0011', authProviders.length + 1),
        user_id: id,
        provider: 'local',
        provider_uid: email,
        email_verified: true,
        phone_verified: true,
        createdAt: now(),
        updatedAt: now(),
      });
    };

    FACTORIES.forEach((f, i) => {
      addUser(
        demoId('0001', i + 1),
        f.owner,
        `factory.owner${i + 1}@${DEMO_EMAIL_DOMAIN}`,
        factoryRole.id
      );
    });
    REVIEWERS.forEach((r, i) => {
      addUser(
        demoId('0001', 100 + i + 1),
        r,
        `reviewer${i + 1}@${DEMO_EMAIL_DOMAIN}`,
        (companyRole || factoryRole).id
      );
    });

    await queryInterface.bulkInsert('Users', users);
    await queryInterface.bulkInsert('UserProfiles', profiles);
    await queryInterface.bulkInsert('UserAuthProviders', authProviders);

    // ---- files: logo, banner and 2 gallery images per factory (Factory.belongsTo Files x2 + gallery) ----
    const files = [];
    const addFile = (id, name, key) => {
      files.push({
        id,
        name,
        key,
        mime_type: 'image/png',
        url: `https://prodex-s3-dev-bucket.s3.eu-central-1.amazonaws.com/${key}`,
        size: 204800,
        status: 'uploaded',
        createdAt: now(),
        updatedAt: now(),
      });
    };

    const filesPerFactory = 5; // logo, banner, 2 gallery images, 1 certificate attachment
    FACTORIES.forEach((f, i) => {
      const base = i * filesPerFactory;
      const slug = f.name_en.toLowerCase().replace(/\s+/g, '-');
      addFile(demoId('0002', base + 1), `${slug}-logo.png`, `factories/demo/${slug}/logo.png`);
      addFile(demoId('0002', base + 2), `${slug}-banner.png`, `factories/demo/${slug}/banner.png`);
      addFile(demoId('0002', base + 3), `${slug}-gallery-1.png`, `factories/demo/${slug}/gallery-1.png`);
      addFile(demoId('0002', base + 4), `${slug}-gallery-2.png`, `factories/demo/${slug}/gallery-2.png`);
      addFile(demoId('0002', base + 5), `${slug}-certificate.png`, `factories/demo/${slug}/certificate.png`);
    });
    await queryInterface.bulkInsert('Files', files);

    // ---- factories ----
    const factories = FACTORIES.map((f, i) => {
      const base = i * filesPerFactory;
      return {
        id: demoId('0003', i + 1),
        name_en: f.name_en,
        name_ar: f.name_ar,
        info_en: f.info_en,
        info_ar: f.info_ar,
        address: f.address,
        coordinates: f.coordinates,
        contact_email: `factory.owner${i + 1}@${DEMO_EMAIL_DOMAIN}`,
        contact_phone: f.owner.phone,
        web_url: `https://www.${f.name_en.toLowerCase().replace(/\s+/g, '')}.com`,
        logo_file_id: demoId('0002', base + 1),
        banner_file_id: demoId('0002', base + 2),
        user_id: demoId('0001', i + 1),
        industry_id: industries[i % (industries.length || 1)]?.id || null,
        status: 'verified',
        documents_submitted_at: now(),
        reviewed_at: now(),
        plan_id: PLAN_ID,
        createdAt: now(),
        updatedAt: now(),
      };
    });
    await queryInterface.bulkInsert('Factories', factories);

    // ---- gallery join rows (Factory.belongsToMany Files through FactoryGalleries) ----
    const galleries = [];
    FACTORIES.forEach((f, i) => {
      const base = i * filesPerFactory;
      [3, 4].forEach((offset, j) => {
        galleries.push({
          id: demoId('0004', i * 2 + j + 1),
          factory_id: demoId('0003', i + 1),
          file_id: demoId('0002', base + offset),
          createdAt: now(),
          updatedAt: now(),
        });
      });
    });
    await queryInterface.bulkInsert('FactoryGalleries', galleries);

    // ---- certificates (Factory.hasMany Certificate) ----
    const certificates = FACTORIES.map((f, i) => ({
      id: demoId('0005', i + 1),
      factory_id: demoId('0003', i + 1),
      title: `ISO 9001:2015 - ${f.name_en}`,
      description: 'Quality management system certification.',
      attachment: demoId('0002', i * filesPerFactory + 5),
      releasedAt: new Date('2025-01-15'),
      createdAt: now(),
      updatedAt: now(),
    }));
    await queryInterface.bulkInsert('Certificates', certificates);

    // ---- reviews (Factory.hasMany Reviews, rated by the reviewer users) ----
    const reviews = [];
    FACTORIES.forEach((f, i) => {
      REVIEWERS.forEach((r, j) => {
        reviews.push({
          rater_user_id: demoId('0001', 100 + j + 1),
          factory_id: demoId('0003', i + 1),
          rate: 3 + ((i + j) % 3),
          message: `Great experience working with ${f.name_en}. Reliable delivery and good quality.`,
          createdAt: now(),
          updatedAt: now(),
        });
      });
    });
    await queryInterface.bulkInsert('FactoryReviews', reviews);

    // ---- products (Product.belongsTo Factory, category required) ----
    const products = [];
    if (categories.length) {
      FACTORIES.forEach((f, i) => {
        const factory = factories[i];
        const matching = categories.filter((c) => c.industry_id === factory.industry_id);
        const pool = matching.length ? matching : categories;
        for (let p = 0; p < 2; p++) {
          products.push({
            id: demoId('0006', i * 2 + p + 1),
            factory_id: factory.id,
            title_en: `${f.name_en} Product ${p + 1}`,
            title_ar: `${f.name_ar} منتج ${p + 1}`,
            description_en: `High quality product ${p + 1} manufactured by ${f.name_en}.`,
            description_ar: `منتج عالي الجودة رقم ${p + 1} من إنتاج ${f.name_ar}.`,
            category_id: pool[p % pool.length].id,
            moq: 100 * (p + 1),
            production_capacity: 5000 * (p + 1),
            lead_time_in_days: 14 + 7 * p,
            createdAt: now(),
            updatedAt: now(),
          });
        }
      });
      await queryInterface.bulkInsert('Products', products);
    } else {
      console.warn('FactoryDemoSeeder: no Categories found, skipping Products (run the category seeder first for products).');
    }

    // ---- quote requests + responses (Factory.hasMany QuoteRequest / RequestResponse) ----
    if (products.length) {
      const quoteRequests = FACTORIES.map((f, i) => ({
        id: demoId('0007', i + 1),
        title: `Bulk order request for ${f.name_en}`,
        company_id: null,
        factory_id: demoId('0003', i + 1),
        product_id: products[i * 2].id,
        category_id: products[i * 2].category_id,
        quotation_deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        expected_delivery_date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        quantity: 1000 * (i + 1),
        specifications: 'Standard specifications, packaging suitable for export.',
        budget: 25000 * (i + 1),
        archived: false,
        status: 'pending',
        createdAt: now(),
        updatedAt: now(),
      }));
      await queryInterface.bulkInsert('QuoteRequests', quoteRequests);

      const responses = quoteRequests.map((q, i) => ({
        id: demoId('0008', i + 1),
        request_id: q.id,
        factory_id: q.factory_id,
        proposed_price: (q.budget * 0.9).toFixed(2),
        proposed_delivery_time: '30 days',
        message: 'We can fulfill this order within the requested timeline at the proposed price.',
        createdAt: now(),
        updatedAt: now(),
      }));
      await queryInterface.bulkInsert('RequestResponses', responses);
    }
  },

  async down(queryInterface, Sequelize) {
    const { Op } = Sequelize;
    // rebuild the deterministic ids used in up() (uuid columns don't support LIKE in Postgres)
    const range = (block, count, start = 1) =>
      Array.from({ length: count }, (_, k) => demoId(block, start + k));
    const factoryIds = range('0003', FACTORIES.length);
    const userIds = [
      ...range('0001', FACTORIES.length),
      ...range('0001', REVIEWERS.length, 101),
    ];

    // children first, then parents (FK-safe order)
    await queryInterface.bulkDelete('RequestResponses', { id: { [Op.in]: range('0008', FACTORIES.length) } }, {});
    await queryInterface.bulkDelete('QuoteRequests', { id: { [Op.in]: range('0007', FACTORIES.length) } }, {});
    await queryInterface.bulkDelete('Products', { id: { [Op.in]: range('0006', FACTORIES.length * 2) } }, {});
    await queryInterface.bulkDelete('FactoryReviews', { factory_id: { [Op.in]: factoryIds } }, {});
    await queryInterface.bulkDelete('Certificates', { id: { [Op.in]: range('0005', FACTORIES.length) } }, {});
    await queryInterface.bulkDelete('FactoryGalleries', { id: { [Op.in]: range('0004', FACTORIES.length * 2) } }, {});
    await queryInterface.bulkDelete('Factories', { id: { [Op.in]: factoryIds } }, {});
    await queryInterface.bulkDelete('Files', { id: { [Op.in]: range('0002', FACTORIES.length * 5) } }, {});
    await queryInterface.bulkDelete('UserAuthProviders', { id: { [Op.in]: range('0011', userIds.length) } }, {});
    await queryInterface.bulkDelete('UserProfiles', { id: { [Op.in]: range('0010', userIds.length) } }, {});
    await queryInterface.bulkDelete('Users', { id: { [Op.in]: userIds } }, {});
    await queryInterface.bulkDelete('Plans', { id: PLAN_ID }, {});
  },
};
