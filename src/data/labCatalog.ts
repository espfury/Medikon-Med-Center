import type { LabCategory, LabTest } from '../types';

/**
 * Complete Medikon laboratory price list (прайс 1.xlsx).
 * 13 categories, 62 sub-tests, prices in so'm (UZS).
 * Russian names are kept exactly as written in the price list;
 * `uzHint` gives staff and patients a short Uzbek explanation.
 */
export const LAB_CATALOG_VERSION = 18;

interface LabCategorySeed {
  id: string;
  name: string;
  uzHint: string;
  fasting: boolean;
  turnaroundHours: number;
  turnaroundLabel: string;
  prep: string[];
  note: string;
  tests: [name: string, price: number | null][];
}

const LAB_SEED: LabCategorySeed[] = [
  {
    id: 'kk',
    name: 'ОБЩИЙ АНАЛИЗ КРОВИ',
    uzHint: 'Umumiy qon tahlili',
    fasting: false,
    turnaroundHours: 3,
    turnaroundLabel: '2–3 soat ichida',
    prep: [
      'Qon barmoq uchi yoki venadan olinadi.',
      'Tahlildan 1 soat oldin choy, qahva va sigaret ichmang.',
      "Oldingi kuni yog'li va og'ir ovqat iste'mol qilmang.",
    ],
    note: 'Qon hujayralari, gemoglobin va yallig‘lanish belgilari baholanadi.',
    tests: [
      ['Развернутый анализ крови (21 показателей)', 65000],
      ['Время свертываемости крови (ВСК)', 15000],
      ['Скорость оседания эритроцитов (СОЭ)', 20000],
      ['Ревма проба', 160000],
      ['Ревматоидный фактор', 40000],
      ['Группа крови ( Резус-фактор )', 60000],
    ],
  },
  {
    id: 'bio',
    name: 'БИОХИМИЧЕСКИЕ АНАЛИЗЫ',
    uzHint: 'Bioximik qon tahlillari',
    fasting: true,
    turnaroundHours: 8,
    turnaroundLabel: 'Bugun soat 17:00 gacha',
    prep: [
      'Ertalab och qoringa (8–12 soat ovqat yemasdan) topshiriladi.',
      'Faqat oddiy gazsiz suv ichish mumkin.',
      'Alkogolni tahlildan 48 soat oldin to‘xtating.',
    ],
    note: 'Jigar, buyrak va qand almashinuvi ko‘rsatkichlari.',
    tests: [
      ['Аланинаминотрансфераза (АЛТ)', 40000],
      ['Аспартатаминотрансфераза (АСТ)', 40000],
      ['Билирубин (общ, пр, непр)', 60000],
      ['Общий белок', 40000],
      ['Глюкоза', 40000],
      ['Алфа-амилаза', null],
      ['Креатинин', 40000],
      ['Мочевина', 40000],
    ],
  },
  {
    id: 'lipid',
    name: 'ЛИПИДНЫЙ СПЕКТР',
    uzHint: 'Lipid (xolesterin) spektri',
    fasting: true,
    turnaroundHours: 8,
    turnaroundLabel: 'Bugun soat 17:00 gacha',
    prep: [
      '12 soat och qoringa topshiriladi.',
      "Oldingi kuni kechqurun yog'li va qovurilgan ovqat iste'mol qilmang.",
      'Faqat gazsiz suv ichish mumkin.',
    ],
    note: 'Yurak-qon tomir xavfini baholash uchun xolesterin ko‘rsatkichi.',
    tests: [['Холестерин общий', 40000]],
  },
  {
    id: 'elektrolit',
    name: 'Электролиты',
    uzHint: 'Elektrolitlar',
    fasting: true,
    turnaroundHours: 8,
    turnaroundLabel: 'Bugun soat 17:00 gacha',
    prep: [
      'Ertalab och qoringa topshiriladi.',
      'Tahlildan oldin ko‘p suv ichmang — natija suyultirilishi mumkin.',
      'Mineral qo‘shimchalarini shifokor bilan kelishib to‘xtating.',
    ],
    note: 'Qondagi kaliy, kaltsiy va magniy balansi.',
    tests: [
      ['Калий', 40000],
      ['Кальций', 40000],
      ['Магний', 40000],
    ],
  },
  {
    id: 'revmo',
    name: 'РЕВМАТОИДНЫЕ ФАКТОРЫ (качественный метод)',
    uzHint: 'Revmatoid omillar (sifat usuli)',
    fasting: true,
    turnaroundHours: 8,
    turnaroundLabel: 'Bugun soat 17:00 gacha',
    prep: [
      'Ertalab och qoringa topshiriladi.',
      "Yallig'lanishga qarshi dorilarni shifokor ruxsati bilan to'xtating.",
      "Tahlildan oldin og'ir jismoniy ishdan saqlaning.",
    ],
    note: "Bo'g'im yallig'lanishi va revmatizm belgilarini aniqlash.",
    tests: [
      ['RF – ревматоидный фактор', 55000],
      ['CRP – С реактивный белок', 55000],
      ['ASLO – антистрептолизин - О', 55000],
    ],
  },
  {
    id: 'mocha',
    name: 'АНАЛИЗ МОЧИ',
    uzHint: 'Siydik tahlili',
    fasting: false,
    turnaroundHours: 4,
    turnaroundLabel: '3–4 soat ichida',
    prep: [
      'Ertalabki birinchi siydik yig‘iladi.',
      'Hygienik tozalashdan keyin o‘rta qismi idishga olinadi.',
      'Siydikni yig‘gandan keyin 1–2 soat ichida topshiring.',
    ],
    note: 'Buyrak va siydik yo‘llari holatini baholash.',
    tests: [['Общий анализ мочи', 40000]],
  },
  {
    id: 'ekspress',
    name: 'ЭКСПРЕСС-ТЕСТ',
    uzHint: 'Tezkor testlar',
    fasting: false,
    turnaroundHours: 24,
    turnaroundLabel: 'Ertasi kuni soat 12:00 da',
    prep: [
      'Tahlil kunning istalgan vaqtida topshiriladi.',
      'Tayyorgarlik talab qilinmaydi.',
      'Musbat natijada qo‘shimcha tasdiqlovchi test tavsiya etiladi.',
    ],
    note: 'Gepatit B va C ni tezkor aniqlash.',
    tests: [
      ['HbsAg IgG', 40000],
      ['Anti-HCV IgG', 40000],
    ],
  },
  {
    id: 'koagulogramma',
    name: 'Коагулограмма',
    uzHint: 'Qon ivish tizimi',
    fasting: true,
    turnaroundHours: 3,
    turnaroundLabel: '2–3 soat ichida',
    prep: [
      "Ertalab och qoringa topshiriladi (8 soatdan kam bo'lmagan holda).",
      "Qon ivishiga ta'sir qiluvchi dorilarni faqat shifokor ruxsati bilan to'xtating.",
      "Tahlildan 1 kun oldin alkogol iste'mol qilmang.",
    ],
    note: 'Operatsiya va homiladorlikdan oldin ivish tekshiruvi.',
    tests: [
      ['Протромбиновое время ПТИ МНО', 110000],
      ['АЧТВ', 65000],
      ['Фибриноген', 65000],
      ['Тромбиновое время, соотношение', 65000],
      ['Протромбиновое время', 65000],
      ['ПТИ', 65000],
      ['МНО', 65000],
    ],
  },
  {
    id: 'allergiya',
    name: 'Аллергия ( ИФА метод )',
    uzHint: 'Allergiya (IFA usuli)',
    fasting: false,
    turnaroundHours: 24,
    turnaroundLabel: 'Ertasi kuni soat 12:00 da',
    prep: [
      'Qon ertalab topshiriladi.',
      'Antigistamin dorilarni 3 kun oldin to‘xtatish tavsiya etiladi.',
      'Tahlildan oldin jismoniy zo‘riqishdan saqlaning.',
    ],
    note: 'Umumiy IgE orqali allergiyaga moyillikni baholash.',
    tests: [['Иммуноглобулин Е', 80000]],
  },
  {
    id: 'torch',
    name: 'TORCH-инфекции (ИФА метод)',
    uzHint: 'TORCH-infeksiyalar (IFA usuli)',
    fasting: false,
    turnaroundHours: 24,
    turnaroundLabel: 'Ertasi kuni soat 12:00 da',
    prep: [
      'Qon ertalab, och qoringa topshirilsa aniqroq bo‘ladi.',
      'Tahlildan 1 kun oldin alkogol iste’mol qilmang.',
      'Homiladorlik rejalashtirilganda shifokorga xabar bering.',
    ],
    note: 'IgG — o‘tgan infeksiya, Ig M — faol infeksiya belgisi.',
    tests: [
      ['Toxoplazma Gondii Ig G', 95000],
      ['Toxoplazma Gondii Ig M', 95000],
      ['Cytomegalovirus Ig G', 95000],
      ['Cytomegalovirus Ig M', 95000],
      ['Chlamydia trachomatis Ig G', 95000],
      ['Chlamydia trachomatis Ig M', 95000],
      ['Mycoplasma hominis Ig G', 95000],
      ['Mycoplasma hominis Ig M', 95000],
      ['Ureaplasma urealyticum Ig G', 95000],
      ['Ureaplasma urealyticum Ig M', 95000],
      ['Trichomonas Vaginalis Ig G', 95000],
      ['Trichomonas Vaginalis Ig M', 95000],
      ['Herpes Simpex 1 Ig G', 95000],
      ['Herpes Simpex 1 Ig M', 95000],
      ['Herpes Simpex 2 Ig G', 95000],
      ['Herpes Simpex 2 Ig M', 95000],
      ['Herpes Simpex 1/2 Ig G', 95000],
      ['Herpes Simpex 1/2 Ig M', 95000],
    ],
  },
  {
    id: 'gormon',
    name: 'Гормоны',
    uzHint: 'Gormonlar',
    fasting: true,
    turnaroundHours: 24,
    turnaroundLabel: 'Ertasi kuni soat 12:00 da',
    prep: [
      'Qon ertalab, soat 08:00–10:00 oralig‘ida olinadi.',
      'Gormon dorilarini ichayotgan bo‘lsangiz, shifokorga xabar bering.',
      'Tahlildan 8 soat oldin kuchli jismoniy zo‘riqishdan saqlaning.',
    ],
    note: 'Qalqonsimon bez va jinsiy gormonlar darajasi.',
    tests: [
      ['Тиреотропный гормон. ТТГ', 95000],
      ['Тироксин свободниый Т4', 95000],
      ['Естрадиол', 95000],
      ['Свободный тестостерон', 95000],
      ['Ат-ТПО ( Антитела к тиреопероксидазе )', 95000],
    ],
  },
  {
    id: 'urogenital',
    name: 'ИССЛЕДОВАНИЕ УРОГЕНИТАЛЬНОГО ТРАКТА',
    uzHint: 'Urogenital trakt tekshiruvi',
    fasting: false,
    turnaroundHours: 24,
    turnaroundLabel: 'Ertasi kuni soat 12:00 da',
    prep: [
      'Tekshiruvdan 2–3 soat oldin siydik chiqarmang.',
      'Tekshiruvdan 24 soat oldin jinsiy aloqadan saqlaning.',
      'Antibiotik va vaginal dorilarni shifokor bilan kelishib to‘xtating.',
    ],
    note: 'Mikroskopik tekshiruv: yallig‘lanish hujayralari va flora.',
    tests: [
      ['Мазок из выделений у женщин', 40000],
      ['Мазок из уретры у женщин', 40000],
      ['Мазок из влагалища у женщин', 40000],
      ['Мазок из цервикального канала у женщин', 40000],
      ['Мазок из 3-х точек', 40000],
    ],
  },
  {
    id: 'vitamin',
    name: 'ВИТАМИНЫ',
    uzHint: 'Vitaminlar',
    fasting: false,
    turnaroundHours: 72,
    turnaroundLabel: '3 ish kuni',
    prep: [
      'Tahlil kunning istalgan vaqtida topshiriladi.',
      'Vitamin qo‘shimchalarini 2 hafta oldin to‘xtatish tavsiya etiladi.',
      'Oldingi kuni qattiq quyosh ostida uzoq turishdan saqlaning.',
    ],
    note: "Vitamin D va qand nazorati ko'rsatkichlari.",
    tests: [
      ['Гликированный Гемоглабин', 115000],
      ['Витамин Д', 150000],
    ],
  },
];

export const LAB_CATEGORIES: LabCategory[] = LAB_SEED.map(({ id, name, uzHint }) => ({
  id,
  name,
  uzHint,
}));

export const LAB_TESTS: LabTest[] = LAB_SEED.flatMap((category) =>
  category.tests.map(([name, price], index) => ({
    id: `lab-${category.id}-${index + 1}`,
    name,
    categoryId: category.id,
    price,
    turnaroundHours: category.turnaroundHours,
    turnaroundLabel: category.turnaroundLabel,
    fasting: category.fasting,
    prep: [...category.prep],
    note: category.note,
  })),
);

/** Number of sub-tests in each category (used by the public catalog). */
export function labCounts(tests: LabTest[]): Record<string, number> {
  return tests.reduce<Record<string, number>>((acc, test) => {
    acc[test.categoryId] = (acc[test.categoryId] ?? 0) + 1;
    return acc;
  }, {});
}
