import cmsData from "./wp.generated.json";

/**
 * Контент по умолчанию. Значения из WordPress (если он подключён) накладываются
 * поверх этих данных на этапе сборки — см. scripts/pull-wordpress.mjs.
 */
const baseSite = {
  name: "Akrapro Detailing",
  shortName: "Akrapro",
  tagline: "Детейлинг-студия в Грозном",
  city: "Грозный",
  address: "г. Грозный, ул. Ханкальская, 81",
  addressShort: "ул. Ханкальская, 81",
  phone: "+7 (989) 930-66-55",
  phoneHref: "tel:+79899306655",
  whatsapp: "79899306665",
  hours: "Ежедневно · по записи",
  coordinates: "43.3169° N · 45.6981° E",
  mapUrl: "https://yandex.ru/maps/?text=" + encodeURIComponent("Грозный, Ханкальская 81"),
  mapEmbed:
    "https://yandex.ru/map-widget/v1/?text=" +
    encodeURIComponent("Грозный, Ханкальская 81") +
    "&z=16",
} as const;

const baseNav = [
  { label: "Услуги", href: "#services" },
  { label: "Работы", href: "#portfolio" },
  { label: "Медиа", href: "#media" },
  { label: "Школа", href: "#school" },
  { label: "Контакты", href: "#contacts" },
] as const;

const baseHero = {
  eyebrow: "Детейлинг-студия · Грозный",
  title: ["Блеск,", "который", "держит", "удар"],
  lead:
    "Полировка, керамика, оклейка и защита автомобиля. Возвращаем машине заводской вид — и сохраняем его надолго.",
  primary: "Записаться",
  secondary: "Смотреть работы",
  image: {
    src: "/images/work/w15-1280.webp",
    srcSet: "/images/work/w15-900.webp 900w, /images/work/w15-1280.webp 1280w",
    webpSrcSet: "",
    sizes: "100vw",
    width: 1280,
    height: 853,
    alt: "Чёрный седан в свете ламп детейлинг-студии Akrapro",
  },
  note: "Mercedes-Benz CLS · полировка и защита",
  facts: [
    { value: 5000, suffix: "+", label: "автомобилей в работе", animate: true },
    { value: 8, suffix: "+", label: "лет в детейлинге", animate: true },
    { value: 37, suffix: "", label: "мастеров в штате", animate: true },
    { value: 2017, suffix: "", label: "год основания", animate: false },
  ],
};

const baseMarquee = [
  "Полировка",
  "Керамика",
  "Оклейка плёнкой",
  "Бронирование",
  "Антидождь",
  "Химчистка",
  "Автосигнализация",
  "Доводчики дверей",
];

const baseStudio = {
  eyebrow: "Студия",
  title: ["Не просто чистим.", "Возвращаем форму."],
  lead:
    "Akrapro — студия детейлинга в Грозном. Работаем с автомобилями любого класса: от ежедневных седанов до коллекционных спорткаров. Собственная школа, сертифицированные мастера и материалы, которые выбираем по результату, а не по цене.",
  image: {
    src: "/images/work/w13-1500.webp",
    srcSet: "/images/work/w13-900.webp 900w, /images/work/w13-1500.webp 1500w",
    alt: "BMW M5 после оклейки матовой плёнкой в студии Akrapro",
    sizes: "(min-width: 1024px) 46vw, 100vw",
  },
  detail: {
    src: "/images/work/w10-800.webp",
    srcSet: "/images/work/w10-520.webp 520w, /images/work/w10-800.webp 800w",
    alt: "Кастомный оранжевый интерьер автомобиля",
    sizes: "(min-width: 1024px) 18vw, 40vw",
  },
  badge: { value: "2017", label: "год основания студии" },
  principles: [
    {
      index: "01",
      title: "Оборудование и контроль",
      text: "Полировальные системы, лампы для контроля ЛКП и замер толщины покрытия на каждом этапе.",
    },
    {
      index: "02",
      title: "Химия мировых брендов",
      text: "Проверенные составы для детейлинга. Безопасность покрытия и предсказуемый результат без экспериментов на клиентской машине.",
    },
    {
      index: "03",
      title: "Мастера, а не исполнители",
      text: "37 специалистов в штате, внутренние тренинги и своя школа. Каждый автомобиль ведёт мастер, а не случайный подрядчик.",
    },
  ],
};

const baseProcess = {
  eyebrow: "Процесс",
  title: ["Прозрачно", "на каждом", "этапе"],
  lead:
    "До начала работ вы понимаете, что и зачем мы делаем, сколько это стоит и когда забирать автомобиль.",
  steps: [
    {
      index: "01",
      title: "Осмотр",
      text: "Оцениваем состояние ЛКП, салона и оптики. Фиксируем дефекты и показываем их вам.",
    },
    {
      index: "02",
      title: "План и смета",
      text: "Предлагаем решение под задачу и бюджет. Согласовываем стоимость до начала работ.",
    },
    {
      index: "03",
      title: "Работа",
      text: "Готовим поверхность, выполняем полировку, покрытие или оклейку. Держим вас в курсе.",
    },
    {
      index: "04",
      title: "Контроль",
      text: "Проверяем результат под контрольно-измерительным светом и выдаём автомобиль.",
    },
  ],
};

export type ServiceItem = {
  name: string;
  price: string;
};

export type ServiceGroup = {
  id: string;
  index: string;
  tag: string;
  title: string;
  summary: string;
  image: string;
  imageSrcSet?: string;
  imageWebpSrcSet?: string;
  imageSizes?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt?: string;
  items: ServiceItem[];
};

const baseServices: ServiceGroup[] = [
  {
    id: "wrap",
    index: "01",
    tag: "Кузов",
    title: "Оклейка и защита",
    summary: "Полиуретан, винил и антигравийные плёнки",
    image: "/images/work/w13-900.webp",
    items: [
      { name: "Оклейка «вкруг» глянцевым полиуретаном", price: "по запросу" },
      { name: "Антигравийные и виниловые плёнки", price: "по запросу" },
      { name: "Оклейка «зоны риска»", price: "от 45 000 ₽" },
      { name: "Оклейка оптики", price: "от 4 000 ₽" },
      { name: "Виниловая или чёрная полиуретановая плёнка", price: "от 1 000 ₽" },
    ],
  },
  {
    id: "coating",
    index: "02",
    tag: "Защита",
    title: "Защитные покрытия",
    summary: "Керамика, жидкое стекло и гидрофоб",
    image: "/images/work/w01-640.webp",
    items: [
      { name: "Полировка + керамика, 3 слоя", price: "от 33 000 ₽" },
      { name: "Полировка + керамика, 2 слоя", price: "от 22 000 ₽" },
      { name: "Полировка + жидкое стекло, 2 слоя", price: "от 20 000 ₽" },
      { name: "Керамика для дисков", price: "от 4 000 ₽" },
      { name: "Антидождь", price: "от 2 500 ₽" },
    ],
  },
  {
    id: "polish",
    index: "03",
    tag: "ЛКП",
    title: "Полировка",
    summary: "Убираем дефекты и возвращаем глубину цвета",
    image: "/images/work/w14-900.webp",
    items: [
      { name: "Детейлинг-полировка", price: "по запросу" },
      { name: "Предпродажная полировка", price: "от 10 000 ₽" },
      { name: "Полировка фар", price: "от 1 500 ₽" },
      { name: "Удаление мелких царапин", price: "по запросу" },
    ],
  },
  {
    id: "comfort",
    index: "04",
    tag: "Комфорт",
    title: "Комфорт и безопасность",
    summary: "Доводчики, сигнализация и защита от угона",
    image: "/images/work/w15-900.webp",
    items: [
      { name: "Установка доводчиков дверей", price: "по запросу" },
      { name: "Автосигнализация Pandora / Pandect", price: "по запросу" },
      { name: "Бронирование лобового стекла", price: "по запросу" },
      { name: "Химчистка салона", price: "по запросу" },
    ],
  },
];

export type Work = {
  index: string;
  src: string;
  srcSet: string;
  webpSrcSet?: string;
  width?: number;
  height?: number;
  alt: string;
  tag: string;
  title: string;
  meta: string;
  size: string;
};

const baseWorks: Work[] = [
  {
    index: "01",
    src: "/images/work/w08-1000.webp",
    srcSet: "/images/work/w08-640.webp 640w, /images/work/w08-1000.webp 1000w",
    alt: "Mercedes-Benz SLR McLaren в детейлинг-студии Akrapro",
    tag: "Детейлинг",
    title: "Mercedes SLR",
    meta: "Подготовка к выдаче",
    size: "lg:col-span-7",
  },
  {
    index: "02",
    src: "/images/work/w01-1100.webp",
    srcSet: "/images/work/w01-640.webp 640w, /images/work/w01-1100.webp 1100w",
    alt: "Красный Mercedes-AMG после керамического покрытия",
    tag: "Керамика",
    title: "Mercedes-AMG",
    meta: "Керамика · 3 слоя",
    size: "lg:col-span-5",
  },
  {
    index: "03",
    src: "/images/work/w13-1500.webp",
    srcSet: "/images/work/w13-900.webp 900w, /images/work/w13-1500.webp 1500w",
    alt: "BMW M5 с матовой плёнкой в студии",
    tag: "Оклейка",
    title: "BMW M5",
    meta: "Матовая плёнка",
    size: "lg:col-span-4",
  },
  {
    index: "04",
    src: "/images/work/w09-1000.webp",
    srcSet: "/images/work/w09-640.webp 640w, /images/work/w09-1000.webp 1000w",
    alt: "Bugatti Veyron после полировки в студии Akrapro",
    tag: "Полировка",
    title: "Bugatti Veyron",
    meta: "Полировка · защита",
    size: "lg:col-span-4",
  },
  {
    index: "05",
    src: "/images/work/w10-800.webp",
    srcSet: "/images/work/w10-520.webp 520w, /images/work/w10-800.webp 800w",
    alt: "Оранжевый кастомный интерьер автомобиля",
    tag: "Салон",
    title: "Кастом-интерьер",
    meta: "Ручная работа",
    size: "lg:col-span-4",
  },
  {
    index: "06",
    src: "/images/work/w14-1500.webp",
    srcSet: "/images/work/w14-900.webp 900w, /images/work/w14-1500.webp 1500w",
    alt: "Полировка кузова Toyota Camry",
    tag: "Полировка",
    title: "Toyota Camry",
    meta: "Детейлинг-полировка",
    size: "lg:col-span-7",
  },
  {
    index: "07",
    src: "/images/work/w04-1000.webp",
    srcSet: "/images/work/w04-640.webp 640w, /images/work/w04-1000.webp 1000w",
    alt: "Спортбайк с кастомной оклейкой",
    tag: "Оклейка",
    title: "Sportbike",
    meta: "Кастомный дизайн",
    size: "lg:col-span-5",
  },
  {
    index: "08",
    src: "/images/work/w15-1280.webp",
    srcSet: "/images/work/w15-900.webp 900w, /images/work/w15-1280.webp 1280w",
    alt: "Mercedes-Benz CLS в свете ламп детейлинг-студии Akrapro",
    tag: "Детейлинг",
    title: "Mercedes CLS",
    meta: "Полировка · защита",
    size: "lg:col-span-5",
  },
];

export type MediaVideo = {
  id: string;
  title: string;
  note: string;
  poster: string;
  posterSrcSet?: string;
  posterWebpSrcSet?: string;
  posterSizes?: string;
  posterWidth?: number;
  posterHeight?: number;
  posterAlt?: string;
};

const baseMedia: {
  eyebrow: string;
  title: string[];
  lead: string;
  featured: MediaVideo;
  episodes: MediaVideo[];
} = {
  eyebrow: "Медиа",
  title: ["Смотрим, как это", "устроено изнутри"],
  lead:
    "Проекты, реставрации и эксперименты студии — на видео. Без постановочных кадров и монтажных чудес.",
  featured: {
    id: "YOMdyd_2fzU",
    title: "Как убрать шагрень с кузова",
    note: "Технология",
    poster: "/images/media/YOMdyd_2fzU-max.jpg",
    posterSrcSet: "",
    posterWebpSrcSet: "",
    posterSizes: "",
    posterWidth: 0,
    posterHeight: 0,
    posterAlt: "",
  },
  episodes: [
    {
      id: "xJj9cHSF4tg",
      title: "Aston Martin DB9 и новый Toyota Tundra 2023",
      note: "Проекты",
      poster: "/images/media/xJj9cHSF4tg.webp",
    },
    {
      id: "_IFyhKa-4aE",
      title: "Собираем самый дорогой Toyota Camry в России",
      note: "Тюнинг",
      poster: "/images/media/_IFyhKa-4aE.webp",
    },
    {
      id: "GaKlATNgAwM",
      title: "Переоборудование магазина в детейлинг-центр",
      note: "Студия",
      poster: "/images/media/GaKlATNgAwM.webp",
    },
    {
      id: "bunRtebU7j4",
      title: "Купил убитый Мустанг под восстановление",
      note: "Реставрация",
      poster: "/images/media/bunRtebU7j4.jpg",
    },
  ],
};

const baseYtChannel = "https://youtube.com/@akra_miami?si=QDyEUN74YUkh_t5C";

export type Course = {
  index: string;
  title: string;
  price: string;
  duration: string;
  image: string;
  imageSrcSet?: string;
  imageWebpSrcSet?: string;
  imageSizes?: string;
  imageWidth?: number;
  imageHeight?: number;
  points: string[];
};

// Course photography: Pexels (free to use under the Pexels license), stored locally.
const baseSchool = {
  eyebrow: "Школа",
  title: ["Учим ремеслу,", "а не теории"],
  lead:
    "Практика на реальных автомобилях, разбор материалов и поддержка после обучения. От базового курса до оклейки плёнкой.",
  image: "/images/school/poster1-359.webp",
  imageSrcSet: "",
  imageWebpSrcSet: "",
  imageSizes: "",
  imageWidth: 0,
  imageHeight: 0,
  alt: "Практическое занятие в школе детейлинга Akrapro",
  courses: [
    {
      index: "01",
      title: "Базовый курс «ДЕТЕЙЛЕР»",
      image: "/images/school/course-basic.jpg",
      price: "70 000 ₽",
      duration: "10–12 дней",
      points: [
        "Химчистка, озонация и консервация салона",
        "Полировка, керамика и жидкое стекло",
        "Помощь с закупом и запуском дела",
      ],
    },
    {
      index: "02",
      title: "Заливка сколов",
      image: "/images/school/course-chips.jpg",
      price: "70 000 ₽",
      duration: "12–15 дней",
      points: [
        "Практика на реальных автомобилях",
        "Инструменты MIRKA и набор для краски",
        "Сертификат и диплом школы",
      ],
    },
    {
      index: "03",
      title: "Чип-тюнинг и диагностика",
      image: "/images/school/course-diagnostics.jpg",
      price: "95 000 ₽",
      duration: "15 дней",
      points: [
        "Принцип работы ДВС и диагностика",
        "Stage 1/2/3, EGR, DPF, AdBlue",
        "3 месяца поддержки после обучения",
      ],
    },
    {
      index: "04",
      title: "Курс автоателье",
      image: "/images/school/course-atelier.jpg",
      price: "75 000 ₽",
      duration: "2 недели",
      points: [
        "Перетяжка потолка и стоек",
        "Руль и клаксон из экокожи",
        "Консультации по открытию дела",
      ],
    },
    {
      index: "05",
      title: "Оклейка полиуретановой плёнкой",
      image: "/images/school/course-ppf.jpg",
      price: "180 000 ₽",
      duration: "Индивидуально",
      points: [
        "Теория и практика оклейки «броней»",
        "Сравнение и выбор плёнок",
        "Самостоятельная оклейка передней части",
      ],
    },
    {
      index: "06",
      title: "Оклейка виниловой плёнкой",
      image: "/images/school/course-vinyl.jpg",
      price: "150 000 ₽",
      duration: "Индивидуально",
      points: [
        "Смена цвета авто винилом",
        "Сравнение разных плёнок",
        "Советы по закупу инструмента",
      ],
    },
  ] as Course[],
};

const baseTrust = [
  "Собственная школа",
  "Сертифицированные мастера",
  "Гарантия на работы",
  "Материалы мировых брендов",
];

/* -------------------------------------------------------------------------
   WordPress overrides (build-time). Only known keys are merged, objects are
   merged recursively and arrays are replaced. Prototype-pollution keys and
   unknown fields are ignored. See scripts/pull-wordpress.mjs.
   ------------------------------------------------------------------------- */

const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Checks that a CMS value has the same required fields/types as the local
 * template. Extra fields are ignored. This prevents malformed WordPress data
 * from crashing the page (for example a service without an `items` array).
 */
function matchesShape(template: unknown, value: unknown): boolean {
  if (Array.isArray(template)) {
    if (!Array.isArray(value)) return false;
    const itemTemplate = template[0];
    return value.every((item) => matchesShape(itemTemplate, item));
  }

  if (isRecord(template)) {
    if (!isRecord(value)) return false;
    return Object.keys(template).every(
      (key) => key in value && matchesShape(template[key], value[key])
    );
  }

  return typeof template === typeof value;
}

function mergeOverride<T>(base: T, override: unknown): T {
  if (override === undefined) return base;

  if (Array.isArray(base)) {
    if (!Array.isArray(override)) return base;
    if (override.length === 0) return [] as T;

    const template = base[0];
    const valid = override.filter((item) => matchesShape(template, item));
    // If every item is broken, keep the safe local fallback.
    return (valid.length ? valid : base) as T;
  }

  if (isRecord(base)) {
    if (!isRecord(override)) return base;

    const result: Record<string, unknown> = { ...base };

    for (const [key, value] of Object.entries(override)) {
      if (BLOCKED_KEYS.has(key) || !(key in result)) continue;
      result[key] = mergeOverride(result[key], value);
    }

    return result as T;
  }

  return typeof override === typeof base ? (override as T) : base;
}

const cms = normalizeCmsImages((cmsData ?? {}) as Record<string, unknown>);

/**
 * Older CMS payloads could omit `srcSet` (the previously used URL sanitizer
 * encoded the spaces/commas). Without this fallback the whole `works` array
 * fails validation and the site silently falls back to local images.
 */
function normalizeCmsImages(payload: Record<string, unknown>): Record<string, unknown> {
  const next = { ...payload };

  const hero = next.hero;
  if (isRecord(hero) && isRecord(hero.image)) {
    const image = hero.image;
    if (typeof image.src === "string" && (typeof image.srcSet !== "string" || image.srcSet === "")) {
      next.hero = { ...hero, image: { ...image, srcSet: image.src } };
    }
  }

  if (Array.isArray(next.works)) {
    next.works = next.works.map((item) => {
      if (!isRecord(item) || typeof item.src !== "string") return item;
      if (typeof item.srcSet === "string" && item.srcSet !== "") return item;
      return { ...item, srcSet: item.src };
    });
  }

  return next;
}

/**
 * The CMS previously stored a number ending in ...55, which is not registered
 * in WhatsApp. Correct it so every WhatsApp button opens a real chat.
 */
const LEGACY_WHATSAPP = "79899306655";
const WHATSAPP_NUMBER = "79899306665";

function normalizeWhatsapp(value: unknown): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits || digits === LEGACY_WHATSAPP) return WHATSAPP_NUMBER;
  return digits;
}

const mergedSite = mergeOverride(baseSite, cms.site);

export const site = {
  ...mergedSite,
  whatsapp: normalizeWhatsapp(mergedSite.whatsapp),
};
export const nav = mergeOverride(baseNav, cms.nav);
export const hero = mergeOverride(baseHero, cms.hero);
export const marquee = mergeOverride(baseMarquee, cms.marquee);
export const studio = mergeOverride(baseStudio, cms.studio);
export const process = mergeOverride(baseProcess, cms.process);
export const services = mergeOverride(baseServices, cms.services);
export const works = mergeOverride(baseWorks, cms.works);
export const media = mergeOverride(baseMedia, cms.media);
export const school = mergeOverride(baseSchool, cms.school);
export const trust = mergeOverride(baseTrust, cms.trust);

export const ytThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const ytUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const ytChannel = mergeOverride(baseYtChannel, cms.ytChannel);

export const wa = (message: string) =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;

export const waBooking = wa("Здравствуйте! Хочу записаться в Akrapro Detailing.");
