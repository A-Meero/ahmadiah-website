// Seeds ONLY facts verified from the current ahmadiah.com (audited Oct 2026),
// plus clearly flagged placeholders (verified:false). Safe to re-run.
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

const categories = [
  ["governmental", "Governmental", "حكومي"],
  ["towers", "Towers", "أبراج"],
  ["commercial-hotels", "Commercial & Hotels", "تجاري وفنادق"],
  ["health", "Health Institutions", "مؤسسات صحية"],
  ["coastal", "Coastal Development", "تطوير الواجهات البحرية"],
  ["airports", "Airports", "مطارات"],
  ["infrastructure", "Infrastructure", "بنية تحتية"],
  ["industrial", "Industrial & Special-Use", "صناعي واستخدامات خاصة"],
  ["headquarters", "Corporate Headquarters", "مقار الشركات"],
];

const subsidiaries = [
  { slug: "aiec", nameEn: "Ahmadiah International Elevator Co. W.L.L.", nameAr: "شركة الأحمدية الدولية للمصاعد ذ.م.م", relationship: "JOINT_VENTURE",
    descEn: "Joint venture between Ahmadiah Contracting & Trading Co. and Hitachi Limited Japan since 2013. Supply, installation and after-sales service of elevators, escalators, moving walks and façade cleaning products. Formerly the Elevator Division of Ahmadiah, and exclusive distributor for Hitachi since 1976.",
    descAr: "مشروع مشترك بين شركة الأحمدية للمقاولات والتجارة وشركة هيتاشي اليابانية منذ عام ٢٠١٣. توريد وتركيب وخدمة ما بعد البيع للمصاعد والسلالم المتحركة والممرات المتحركة ومنتجات تنظيف الواجهات. كانت سابقاً قسم المصاعد في الأحمدية، والموزع الحصري لهيتاشي منذ عام ١٩٧٦." },
  { slug: "al-raed", nameEn: "Al Raed International Trading Co. W.L.L.", nameAr: "شركة الرائد الدولية للتجارة ذ.م.م", relationship: "WHOLLY_OWNED", website: "http://www.alraed-intl.com/",
    descEn: "Trading company established in 1984 and described on the current website as a 100% subsidiary of Ahmadiah. Acts as agent for international firms in infrastructure and the oil, gas and power sectors in Kuwait.",
    descAr: "شركة تجارية تأسست عام ١٩٨٤، وتذكر معلومات الموقع الحالي أنها مملوكة بالكامل للأحمدية. تعمل وكيلاً لشركات عالمية في قطاعات البنية التحتية والنفط والغاز والطاقة في الكويت." },
  { slug: "edrasis", nameEn: "Edrasis – C. Psallidas S.A.", nameAr: "إدراسيس – سي. بساليداس", relationship: "TO_CONFIRM", website: "http://www.edrasis.gr/",
    descEn: "Greek geotechnical engineering company with more than four decades of experience in special technical projects.",
    descAr: "شركة يونانية للهندسة الجيوتقنية تتمتع بخبرة تزيد على أربعة عقود في المشاريع الفنية الخاصة." },
  { slug: "ecovert-fm", nameEn: "Ecovert FM", nameAr: "إيكوفيرت لإدارة المرافق", relationship: "JOINT_VENTURE",
    descEn: "UK total facilities management company. Ecovert FM Kuwait is a joint venture with leading local partners and provides FM advisory services to Al Hamra Tower, Mall 360, Al Kout malls and others.",
    descAr: "شركة بريطانية متخصصة في إدارة المرافق المتكاملة. إيكوفيرت الكويت مشروع مشترك مع شركاء محليين، وتقدم خدمات استشارات إدارة المرافق لبرج الحمراء ومول ٣٦٠ ومجمعات الكوت وغيرها." },
  { slug: "barco", nameEn: "Building and Roads Co. (Barco)", nameAr: "شركة المباني والطرق (باركو)", relationship: "TO_CONFIRM",
    descEn: "Active since 1961, executing roads, infrastructure and asphalting works in Kuwait, including the Fifth Ring Road extension.",
    descAr: "تعمل منذ عام ١٩٦١ في تنفيذ أعمال الطرق والبنية التحتية والأسفلت في الكويت، ومنها امتداد الطريق الدائري الخامس." },
  { slug: "a2z-homestore", nameEn: "A2Z Homestore", nameAr: "إيه تو زد هوم ستور", relationship: "TO_CONFIRM", website: "http://www.a2zhomestore.com/",
    descEn: "Home-making and housewares retailer in Kuwait since 1994.",
    descAr: "متجر لمستلزمات المنزل والأدوات المنزلية في الكويت منذ عام ١٩٩٤." },
  { slug: "readymix", nameEn: "Ahmadiah Readymix Concrete Division", nameAr: "قسم الخرسانة الجاهزة – الأحمدية", relationship: "WHOLLY_OWNED", website: "https://rmc.ahmadiah.com",
    descEn: "Ready-mix concrete division supplying high-strength, high-performance and self-compacting concrete. The current website states it produced Kuwait's highest concrete strength, 1200 kg/cm², for Al Hamra Tower.",
    descAr: "قسم الخرسانة الجاهزة، يورّد خرسانة عالية المقاومة وعالية الأداء وذاتية الدمك. يذكر الموقع الحالي أنه أنتج أعلى مقاومة خرسانة في الكويت، ١٢٠٠ كجم/سم²، لبرج الحمراء." },
];

const milestones = [
  [1954, "Ahmadiah founded", "تأسيس الأحمدية", "Established by Abdul Latif F. Al Thuwainy and Nagib Ibrahim Najjar.", "أسسها عبد اللطيف ف. الثويني ونجيب إبراهيم نجار."],
  [1961, "Barco begins operations", "بدء أعمال باركو", "Building and Roads Co. (Barco) active since 1961.", "بدأت شركة المباني والطرق (باركو) أعمالها عام ١٩٦١."],
  [1976, "Hitachi elevator distribution", "توزيع مصاعد هيتاشي", "Ahmadiah's elevator division becomes exclusive distributor for Hitachi.", "أصبح قسم المصاعد في الأحمدية الموزع الحصري لهيتاشي."],
  [1984, "Al Raed International Trading established", "تأسيس شركة الرائد الدولية للتجارة", "Trading subsidiary established.", "تأسيس الشركة التجارية التابعة."],
  [1994, "Closed shareholding company", "التحول إلى شركة مساهمة مقفلة", "Ahmadiah became a closed shareholding company.", "أصبحت الأحمدية شركة مساهمة مقفلة."],
  [2013, "Joint venture with Hitachi", "مشروع مشترك مع هيتاشي", "Ahmadiah International Elevator Co. formed as a joint venture with Hitachi Limited Japan.", "تأسيس شركة الأحمدية الدولية للمصاعد كمشروع مشترك مع هيتاشي اليابانية."],
];

async function main() {
  for (const [i, [slug, nameEn, nameAr]] of categories.entries())
    await db.category.upsert({ where: { slug }, update: { nameEn, nameAr, sort: i }, create: { slug, nameEn, nameAr, sort: i } });

  for (const [i, s] of subsidiaries.entries())
    await db.subsidiary.upsert({ where: { slug: s.slug }, update: {}, create: { ...s, website: (s as any).website ?? null, status: "PUBLISHED", verified: true, sort: i } });

  for (const [i, [year, titleEn, titleAr, textEn, textAr]] of milestones.entries()) {
    const exists = await db.milestone.findFirst({ where: { year: year as number, titleEn: titleEn as string } });
    if (!exists) await db.milestone.create({ data: { year: year as number, titleEn: titleEn as string, titleAr: titleAr as string, textEn: textEn as string, textAr: textAr as string, status: "PUBLISHED", verified: true, sort: i } });
  }

  await db.location.upsert({ where: { slug: "kuwait-head-office" }, update: {}, create: {
    slug: "kuwait-head-office", nameEn: "Kuwait – Head Office", nameAr: "الكويت – المكتب الرئيسي",
    addressEn: "Shuwaikh Industrial Area, St. 26, Plot 66, P.O. Box 446 Safat 13005, Kuwait",
    addressAr: "المنطقة الصناعية بالشويخ، شارع ٢٦، قطعة ٦٦، ص.ب ٤٤٦ الصفاة ١٣٠٠٥، الكويت",
    phone: "+965 222-66-222", fax: "+965 222-66-333", email: "actc@ahmadiah.com",
    lat: 29.32315, lng: 47.94884, isHeadOffice: true, status: "PUBLISHED", verified: true, sort: 0 } });
  await db.location.upsert({ where: { slug: "ksa-office" }, update: {}, create: {
    slug: "ksa-office", nameEn: "Saudi Arabia (KSA) Office", nameAr: "مكتب المملكة العربية السعودية",
    addressEn: "[PLACEHOLDER] Address to be provided", addressAr: "[بيانات مؤقتة] سيتم تزويد العنوان لاحقاً",
    status: "DRAFT", verified: false, sort: 1 } }); // stays hidden until the address is filled in (Admin → Locations)

  await db.person.upsert({ where: { id: "founder-al-thuwainy" }, update: {}, create: { id: "founder-al-thuwainy", group: "FOUNDER", nameEn: "Abdul Latif F. Al Thuwainy", nameAr: "عبد اللطيف ف. الثويني", titleEn: "Co-founder (1954)", titleAr: "أحد المؤسسين (١٩٥٤)", status: "PUBLISHED", verified: true, sort: 0 } });
  await db.person.upsert({ where: { id: "founder-najjar" }, update: {}, create: { id: "founder-najjar", group: "FOUNDER", nameEn: "Nagib Ibrahim Najjar", nameAr: "نجيب إبراهيم نجار", titleEn: "Co-founder (1954)", titleAr: "أحد المؤسسين (١٩٥٤)", status: "PUBLISHED", verified: true, sort: 1 } });

  const settings: Record<string, string> = {
    "company.legalNameEn": "Ahmadiah Contracting & Trading Co. K.C.S.C.",
    "company.founded": "1954",
    "contact.notifyEmail": "actc@ahmadiah.com",
  };
  for (const [key, value] of Object.entries(settings))
    await db.siteSetting.upsert({ where: { key }, update: {}, create: { key, value } });

  console.log("Seed complete.");
}
main().finally(() => db.$disconnect());
