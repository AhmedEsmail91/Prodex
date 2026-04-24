'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert('Industries', [
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0001',
        name_en: 'Technology',
        name_ar: 'تكنولوجيا',
        description_en: 'Technology companies develop software, hardware, and digital services.',
        description_ar: 'تقوم شركات التكنولوجيا بتطوير البرمجيات والأجهزة والخدمات الرقمية.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0002',
        name_en: 'Healthcare',
        name_ar: 'الرعاية الصحية',
        description_en: 'Healthcare organizations provide medical care, treatment, and wellness services.',
        description_ar: 'تقدم جهات الرعاية الصحية الخدمات الطبية والعلاجية وخدمات العافية.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0003',
        name_en: 'Finance',
        name_ar: 'المالية',
        description_en: 'Finance businesses manage money, investments, lending, and banking services.',
        description_ar: 'تدير الشركات المالية الأموال والاستثمارات والإقراض والخدمات المصرفية.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0004',
        name_en: 'Education',
        name_ar: 'التعليم',
        description_en: 'Education organizations support learning, training, and academic development.',
        description_ar: 'تدعم جهات التعليم التعلم والتدريب والتطوير الأكاديمي.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0005',
        name_en: 'Manufacturing',
        name_ar: 'التصنيع',
        description_en: 'Manufacturing companies produce goods at scale using industrial processes.',
        description_ar: 'تنتج شركات التصنيع السلع على نطاق واسع باستخدام العمليات الصناعية.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0006',
        name_en: 'Retail',
        name_ar: 'التجزئة',
        description_en: 'Retail businesses sell products and services directly to consumers.',
        description_ar: 'تبيع شركات التجزئة المنتجات والخدمات مباشرة للمستهلكين.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0007',
        name_en: 'Energy',
        name_ar: 'الطاقة',
        description_en: 'Energy companies generate, distribute, and manage power resources.',
        description_ar: 'تقوم شركات الطاقة بتوليد وتوزيع وإدارة موارد الطاقة.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0008',
        name_en: 'Transportation',
        name_ar: 'النقل',
        description_en: 'Transportation services move people and goods across regions and markets.',
        description_ar: 'تنقل خدمات النقل الأشخاص والبضائع عبر المناطق والأسواق.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0009',
        name_en: 'Agriculture',
        name_ar: 'الزراعة',
        description_en: 'Agriculture covers farming, crop production, livestock, and food supply chains.',
        description_ar: 'تشمل الزراعة أعمال المزارع وإنتاج المحاصيل والثروة الحيوانية وسلاسل الإمداد الغذائي.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0010',
        name_en: 'Construction',
        name_ar: 'البناء',
        description_en: 'Construction companies build and maintain buildings, infrastructure, and facilities.',
        description_ar: 'تقوم شركات البناء بإنشاء وصيانة المباني والبنية التحتية والمرافق.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0011',
        name_en: 'Hospitality',
        name_ar: 'الضيافة',
        description_en: 'Hospitality businesses provide lodging, food, and guest experiences.',
        description_ar: 'تقدم شركات الضيافة الإقامة والطعام وتجارب الضيوف.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0012',
        name_en: 'Logistics',
        name_ar: 'اللوجستيات',
        description_en: 'Logistics companies coordinate storage, transportation, and delivery operations.',
        description_ar: 'تنظم شركات اللوجستيات عمليات التخزين والنقل والتسليم.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0013',
        name_en: 'Telecommunications',
        name_ar: 'الاتصالات',
        description_en: 'Telecommunications providers offer voice, internet, and network connectivity.',
        description_ar: 'توفر شركات الاتصالات خدمات الصوت والإنترنت والاتصال بالشبكات.',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '7f7c2e6f-5f2e-4d2b-8b87-4b9e1a8f0014',
        name_en: 'Real Estate',
        name_ar: 'العقارات',
        description_en: 'Real estate firms develop, buy, sell, and manage properties.',
        description_ar: 'تطور شركات العقارات وتشتري وتبيع وتدير العقارات.',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {}); 
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Industries', null, {});
  }
};
