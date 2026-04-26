const categories = [
  // =========================
  // Technology (0001)
  // =========================
  {
    id: "c1000001-0000-0000-0000-000000000001",
    name_en: "Software Development",
    name_ar: "تطوير البرمجيات",
    description_en: "Software products, platforms, and development services.",
    description_ar: "منتجات البرمجيات والمنصات وخدمات التطوير.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0001",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1000001-0000-0000-0000-000000000002",
    name_en: "Web Applications",
    name_ar: "تطبيقات الويب",
    description_en: "Frontend and backend web solutions.",
    description_ar: "حلول الويب للواجهة والخلفية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0001",
    parent_id: "c1000001-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1000001-0000-0000-0000-000000000003",
    name_en: "Mobile Applications",
    name_ar: "تطبيقات الهاتف",
    description_en: "Android and iOS application development.",
    description_ar: "تطوير تطبيقات أندرويد و iOS.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0001",
    parent_id: "c1000001-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1000001-0000-0000-0000-000000000004",
    name_en: "Enterprise Systems",
    name_ar: "أنظمة المؤسسات",
    description_en: "ERP, CRM, and large-scale business systems.",
    description_ar: "أنظمة ERP و CRM والأنظمة المؤسسية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0001",
    parent_id: "c1000001-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1000001-0000-0000-0000-000000000005",
    name_en: "Cloud Services",
    name_ar: "خدمات السحابة",
    description_en: "Cloud hosting, DevOps, and infrastructure solutions.",
    description_ar: "استضافة سحابية و DevOps وحلول البنية التحتية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0001",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1000001-0000-0000-0000-000000000006",
    name_en: "Cloud Hosting",
    name_ar: "استضافة سحابية",
    description_en: "Servers, hosting, and managed cloud platforms.",
    description_ar: "خوادم واستضافة ومنصات سحابية مُدارة.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0001",
    parent_id: "c1000001-0000-0000-0000-000000000005",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1000001-0000-0000-0000-000000000007",
    name_en: "DevOps Tools",
    name_ar: "أدوات DevOps",
    description_en: "CI/CD, monitoring, and automation tools.",
    description_ar: "أدوات CI/CD والمراقبة والأتمتة.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0001",
    parent_id: "c1000001-0000-0000-0000-000000000005",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Healthcare (0002)
  // =========================
  {
    id: "c2000002-0000-0000-0000-000000000001",
    name_en: "Medical Equipment",
    name_ar: "المعدات الطبية",
    description_en: "Equipment used in hospitals and clinics.",
    description_ar: "معدات تستخدم في المستشفيات والعيادات.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0002",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c2000002-0000-0000-0000-000000000002",
    name_en: "Diagnostic Devices",
    name_ar: "أجهزة التشخيص",
    description_en: "Testing and diagnostic tools and devices.",
    description_ar: "أدوات وأجهزة الفحص والتشخيص.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0002",
    parent_id: "c2000002-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c2000002-0000-0000-0000-000000000003",
    name_en: "Surgical Instruments",
    name_ar: "الأدوات الجراحية",
    description_en: "Tools used in surgical operations.",
    description_ar: "أدوات تُستخدم في العمليات الجراحية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0002",
    parent_id: "c2000002-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c2000002-0000-0000-0000-000000000004",
    name_en: "Pharmaceuticals",
    name_ar: "الأدوية",
    description_en: "Medicines and healthcare drugs.",
    description_ar: "الأدوية والعلاجات الطبية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0002",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c2000002-0000-0000-0000-000000000005",
    name_en: "Prescription Drugs",
    name_ar: "الأدوية الموصوفة",
    description_en: "Doctor-prescribed medications.",
    description_ar: "الأدوية التي تحتاج وصفة طبية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0002",
    parent_id: "c2000002-0000-0000-0000-000000000004",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c2000002-0000-0000-0000-000000000006",
    name_en: "OTC Medicines",
    name_ar: "أدوية بدون وصفة",
    description_en: "Over-the-counter medicines and treatments.",
    description_ar: "أدوية وعلاجات تباع بدون وصفة طبية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0002",
    parent_id: "c2000002-0000-0000-0000-000000000004",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Finance (0003)
  // =========================
  {
    id: "c3000003-0000-0000-0000-000000000001",
    name_en: "Banking Services",
    name_ar: "الخدمات البنكية",
    description_en: "Banking products and services.",
    description_ar: "منتجات وخدمات البنوك.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0003",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c3000003-0000-0000-0000-000000000002",
    name_en: "Loans & Credit",
    name_ar: "القروض والائتمان",
    description_en: "Personal and business loans and credit services.",
    description_ar: "قروض شخصية وتجارية وخدمات ائتمان.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0003",
    parent_id: "c3000003-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c3000003-0000-0000-0000-000000000003",
    name_en: "Accounts",
    name_ar: "الحسابات",
    description_en: "Savings and current account services.",
    description_ar: "خدمات الحسابات الجارية والتوفير.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0003",
    parent_id: "c3000003-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Education (0004)
  // =========================
  {
    id: "c4000004-0000-0000-0000-000000000001",
    name_en: "Schools & Institutions",
    name_ar: "المدارس والمؤسسات",
    description_en: "Educational institutions and academic organizations.",
    description_ar: "مؤسسات تعليمية ومنظمات أكاديمية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0004",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c4000004-0000-0000-0000-000000000002",
    name_en: "Primary Education",
    name_ar: "التعليم الابتدائي",
    description_en: "Primary and elementary education services.",
    description_ar: "خدمات التعليم الابتدائي والأساسي.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0004",
    parent_id: "c4000004-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c4000004-0000-0000-0000-000000000003",
    name_en: "Higher Education",
    name_ar: "التعليم الجامعي",
    description_en: "Universities and higher education programs.",
    description_ar: "الجامعات وبرامج التعليم العالي.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0004",
    parent_id: "c4000004-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Manufacturing (0005)
  // =========================
  {
    id: "c5000005-0000-0000-0000-000000000001",
    name_en: "Industrial Machinery",
    name_ar: "الآلات الصناعية",
    description_en: "Machines and equipment used in manufacturing plants.",
    description_ar: "آلات ومعدات تُستخدم في المصانع.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0005",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c5000005-0000-0000-0000-000000000002",
    name_en: "Packaging Machines",
    name_ar: "آلات التعبئة والتغليف",
    description_en: "Machines for packaging and wrapping products.",
    description_ar: "آلات تعبئة وتغليف المنتجات.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0005",
    parent_id: "c5000005-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c5000005-0000-0000-0000-000000000003",
    name_en: "Production Lines",
    name_ar: "خطوط الإنتاج",
    description_en: "Complete production line systems.",
    description_ar: "أنظمة خطوط إنتاج كاملة.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0005",
    parent_id: "c5000005-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Retail (0006)
  // =========================
  {
    id: "c6000006-0000-0000-0000-000000000001",
    name_en: "Consumer Goods",
    name_ar: "السلع الاستهلاكية",
    description_en: "Products sold directly to consumers.",
    description_ar: "منتجات تُباع مباشرة للمستهلك.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0006",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c6000006-0000-0000-0000-000000000002",
    name_en: "Home Appliances",
    name_ar: "الأجهزة المنزلية",
    description_en: "Household electrical appliances and devices.",
    description_ar: "الأجهزة الكهربائية المنزلية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0006",
    parent_id: "c6000006-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c6000006-0000-0000-0000-000000000003",
    name_en: "Personal Care",
    name_ar: "العناية الشخصية",
    description_en: "Personal hygiene and beauty products.",
    description_ar: "منتجات النظافة والجمال.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0006",
    parent_id: "c6000006-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Energy (0007)
  // =========================
  {
    id: "c7000007-0000-0000-0000-000000000001",
    name_en: "Renewable Energy",
    name_ar: "الطاقة المتجددة",
    description_en: "Solar, wind, and clean energy solutions.",
    description_ar: "حلول الطاقة الشمسية والرياح والطاقة النظيفة.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0007",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c7000007-0000-0000-0000-000000000002",
    name_en: "Solar Panels",
    name_ar: "الألواح الشمسية",
    description_en: "Solar panels and photovoltaic systems.",
    description_ar: "ألواح شمسية وأنظمة الطاقة الكهروضوئية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0007",
    parent_id: "c7000007-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c7000007-0000-0000-0000-000000000003",
    name_en: "Wind Turbines",
    name_ar: "توربينات الرياح",
    description_en: "Wind power turbines and components.",
    description_ar: "توربينات الرياح ومكوناتها.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0007",
    parent_id: "c7000007-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Transportation (0008)
  // =========================
  {
    id: "c8000008-0000-0000-0000-000000000001",
    name_en: "Vehicle Parts",
    name_ar: "قطع غيار المركبات",
    description_en: "Spare parts for cars, trucks, and buses.",
    description_ar: "قطع غيار للسيارات والشاحنات والحافلات.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0008",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c8000008-0000-0000-0000-000000000002",
    name_en: "Engine Components",
    name_ar: "مكونات المحرك",
    description_en: "Parts related to engines and fuel systems.",
    description_ar: "قطع خاصة بالمحركات وأنظمة الوقود.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0008",
    parent_id: "c8000008-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c8000008-0000-0000-0000-000000000003",
    name_en: "Brake Systems",
    name_ar: "أنظمة الفرامل",
    description_en: "Brake pads, discs, and braking parts.",
    description_ar: "تيل الفرامل والأقراص وأجزاء الفرامل.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0008",
    parent_id: "c8000008-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Agriculture (0009)
  // =========================
  {
    id: "c9000009-0000-0000-0000-000000000001",
    name_en: "Farming Equipment",
    name_ar: "معدات الزراعة",
    description_en: "Machines and tools used in farming operations.",
    description_ar: "آلات وأدوات تُستخدم في العمليات الزراعية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0009",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c9000009-0000-0000-0000-000000000002",
    name_en: "Irrigation Systems",
    name_ar: "أنظمة الري",
    description_en: "Irrigation and watering systems for farms.",
    description_ar: "أنظمة ري وسقي للمزارع.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0009",
    parent_id: "c9000009-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c9000009-0000-0000-0000-000000000003",
    name_en: "Tractors & Machinery",
    name_ar: "الجرارات والآلات",
    description_en: "Tractors and heavy agricultural machines.",
    description_ar: "جرارات وآلات زراعية ثقيلة.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0009",
    parent_id: "c9000009-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Construction (0010)
  // =========================
  {
    id: "c1000010-0000-0000-0000-000000000001",
    name_en: "Building Materials",
    name_ar: "مواد البناء",
    description_en: "Materials used in construction and building projects.",
    description_ar: "مواد تُستخدم في مشاريع البناء والتشييد.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0010",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1000010-0000-0000-0000-000000000002",
    name_en: "Cement & Concrete",
    name_ar: "الأسمنت والخرسانة",
    description_en: "Cement, concrete mixes, and related products.",
    description_ar: "الأسمنت والخرسانة والمنتجات المرتبطة.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0010",
    parent_id: "c1000010-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1000010-0000-0000-0000-000000000003",
    name_en: "Steel & Iron",
    name_ar: "الحديد والصلب",
    description_en: "Structural steel and iron materials.",
    description_ar: "مواد الحديد والصلب الإنشائية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0010",
    parent_id: "c1000010-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Hospitality (0011)
  // =========================
  {
    id: "c1100011-0000-0000-0000-000000000001",
    name_en: "Hotels & Resorts",
    name_ar: "الفنادق والمنتجعات",
    description_en: "Hospitality services for hotels and resorts.",
    description_ar: "خدمات الضيافة للفنادق والمنتجعات.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0011",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1100011-0000-0000-0000-000000000002",
    name_en: "Room Supplies",
    name_ar: "مستلزمات الغرف",
    description_en: "Hotel room furniture and guest supplies.",
    description_ar: "أثاث الغرف ومستلزمات الضيوف.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0011",
    parent_id: "c1100011-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Logistics (0012)
  // =========================
  {
    id: "c1200012-0000-0000-0000-000000000001",
    name_en: "Warehousing",
    name_ar: "التخزين",
    description_en: "Storage and warehouse management services.",
    description_ar: "خدمات التخزين وإدارة المستودعات.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0012",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1200012-0000-0000-0000-000000000002",
    name_en: "Cold Storage",
    name_ar: "التخزين المبرد",
    description_en: "Temperature-controlled storage services.",
    description_ar: "خدمات تخزين بدرجات حرارة مضبوطة.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0012",
    parent_id: "c1200012-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Telecommunications (0013)
  // =========================
  {
    id: "c1300013-0000-0000-0000-000000000001",
    name_en: "Network Equipment",
    name_ar: "معدات الشبكات",
    description_en: "Devices and equipment for telecom networks.",
    description_ar: "أجهزة ومعدات شبكات الاتصالات.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0013",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1300013-0000-0000-0000-000000000002",
    name_en: "Routers & Switches",
    name_ar: "الراوترات والسويتشات",
    description_en: "Network routers, switches, and accessories.",
    description_ar: "الراوترات والسويتشات وملحقاتها.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0013",
    parent_id: "c1300013-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },

  // =========================
  // Real Estate (0014)
  // =========================
  {
    id: "c1400014-0000-0000-0000-000000000001",
    name_en: "Residential Properties",
    name_ar: "العقارات السكنية",
    description_en: "Residential apartments, villas, and housing projects.",
    description_ar: "شقق سكنية وفيلات ومشاريع إسكان.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0014",
    parent_id: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  },
  {
    id: "c1400014-0000-0000-0000-000000000002",
    name_en: "Apartments",
    name_ar: "الشقق",
    description_en: "Apartment units and buildings.",
    description_ar: "وحدات ومباني سكنية.",
    image_id: null,
    industry_id: "7f7c2e6f5f2e4d2b8b874b9e1a8f0014",
    parent_id: "c1400014-0000-0000-0000-000000000001",
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  }
];

exports.categories = categories.map((category) => ({
  ...category,
  id: category.id.replace(/[^a-fA-F0-9]/g, ""),
  parent_id: category.parent_id ? category.parent_id.replace(/[^a-fA-F0-9]/g, "") : null
}));