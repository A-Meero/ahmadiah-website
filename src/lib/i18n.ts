export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);
export const dir = (l: Locale) => (l === "ar" ? "rtl" : "ltr");

/** Pick the localized field; fall back to English when Arabic is empty. */
export function t2<T extends Record<string, any>>(row: T, base: string, l: Locale): string {
  const en = row[`${base}En`] ?? "";
  if (l === "ar") return (row[`${base}Ar`] || en) as string;
  return en as string;
}

export const dict = {
  en: {
    nav: { home: "Home", about: "About", projects: "Projects", subsidiaries: "Subsidiaries", clients: "Clients", news: "News", careers: "Careers", joinUs: "Join Us", leadership: "Leadership", vendors: "Vendors", contact: "Contact", enquire: "Enquire", menu: "Menu", kuwait: "Kuwait", ksa: "KSA", allProjects: "All projects" },
    hero: { eyebrow: "Since 1954", title: "Building Kuwait, one lasting relationship at a time.", sub: "Civil engineering and building construction since 1954.", cta: "Explore Projects", scroll: "Scroll", drag: "Drag to rotate" },
    common: { viewAll: "View all", readMore: "Read more", search: "Search projects", all: "All", location: "Location", client: "Client", value: "Contract value", period: "Construction period", description: "Description", keyFeatures: "Key features", related: "Related projects", noResults: "No projects match your filters.", awaiting: "Awaiting verification", back: "Back", send: "Send message", sent: "Thank you. Your message has been received.", error: "Something went wrong. Please check the form and try again.", theme: "Theme", light: "Light", dark: "Dark", language: "العربية", top: "Back to top", close: "Close", prev: "Previous", next: "Next", expand: "View full screen", gallery: "Gallery", picture: "Picture", sentOk: "Sent", model: "3D model", reset: "Reset view", spin: "Auto-rotate", loading3d: "Loading 3D model…", modelError: "The 3D model could not be loaded.", notFoundTitle: "This page could not be found.", notFoundText: "The page may have moved, or the address may be wrong.", errorTitle: "Something went wrong.", errorText: "Please try again, or return to the homepage.", retry: "Try again", home: "Back to home" },
    home: { years: "Years of experience", employees: "Employees", equipment: "Pieces of equipment", completed: "Completed projects", projects: "Published projects", companies: "Group companies", clients: "Clients served", sectors: "What we build", sectorsSub: "From government landmarks to towers, hospitals and infrastructure.", storySub: "Seven decades of building relationships, one milestone at a time.", ctaTitle: "Let's build something that lasts.", ctaSub: "Tell us about your project and our team will get in touch.", viewProjects: "View projects" },
    sections: { about: "A legacy of building relationships", featured: "Featured projects", divisions: "Group companies", clients: "Our clients", heritage: "Our story", careers: "Join our team" },
    contact: { title: "Contact us", subject: "Subject", first: "First name", last: "Last name", email: "Email", phone: "Phone", interest: "Interest", message: "Message", privacy: "Your details are used only to respond to your enquiry." },
    footer: { rights: "All rights reserved.", certified: "ISO certified" },
  },
  ar: {
    nav: { home: "الرئيسية", about: "من نحن", projects: "المشاريع", subsidiaries: "الشركات التابعة", clients: "العملاء", news: "الأخبار", careers: "الوظائف", joinUs: "انضم إلينا", leadership: "القيادة", vendors: "الموردون", contact: "اتصل بنا", enquire: "استفسار", menu: "القائمة", kuwait: "الكويت", ksa: "السعودية", allProjects: "كل المشاريع" },
    hero: { eyebrow: "منذ عام ١٩٥٤", title: "نبني الكويت، وعلاقاتٍ تدوم.", sub: "الهندسة المدنية وإنشاء المباني منذ عام ١٩٥٤.", cta: "استكشف المشاريع", scroll: "مرّر للأسفل", drag: "اسحب للتدوير" },
    common: { viewAll: "عرض الكل", readMore: "اقرأ المزيد", search: "ابحث في المشاريع", all: "الكل", location: "الموقع", client: "العميل", value: "قيمة العقد", period: "مدة التنفيذ", description: "الوصف", keyFeatures: "أبرز المزايا", related: "مشاريع ذات صلة", noResults: "لا توجد مشاريع مطابقة.", awaiting: "بانتظار التحقق", back: "رجوع", send: "إرسال الرسالة", sent: "شكراً لك، تم استلام رسالتك.", error: "حدث خطأ ما. يرجى مراجعة النموذج والمحاولة مرة أخرى.", theme: "المظهر", light: "فاتح", dark: "داكن", language: "English", top: "العودة للأعلى", close: "إغلاق", prev: "السابق", next: "التالي", expand: "عرض بملء الشاشة", gallery: "معرض الصور", picture: "الصورة", sentOk: "تم الإرسال", model: "نموذج ثلاثي الأبعاد", reset: "إعادة ضبط العرض", spin: "تدوير تلقائي", loading3d: "جارٍ تحميل النموذج…", modelError: "تعذّر تحميل النموذج ثلاثي الأبعاد.", notFoundTitle: "تعذّر العثور على هذه الصفحة.", notFoundText: "ربما نُقلت الصفحة أو أن العنوان غير صحيح.", errorTitle: "حدث خطأ ما.", errorText: "يرجى المحاولة مرة أخرى أو العودة إلى الصفحة الرئيسية.", retry: "حاول مرة أخرى", home: "العودة للرئيسية" },
    home: { years: "عاماً من الخبرة", employees: "موظف", equipment: "معدة وآلية", completed: "مشروعاً منجزاً", projects: "مشاريع منشورة", companies: "شركات المجموعة", clients: "عملاء خدمناهم", sectors: "ماذا نبني", sectorsSub: "من المعالم الحكومية إلى الأبراج والمستشفيات والبنية التحتية.", storySub: "سبعة عقود من بناء العلاقات، محطةً بعد محطة.", ctaTitle: "لنبنِ معاً ما يدوم.", ctaSub: "حدّثنا عن مشروعك وسيتواصل معك فريقنا.", viewProjects: "عرض المشاريع" },
    sections: { about: "إرثٌ من بناء العلاقات", featured: "مشاريع مميزة", divisions: "شركات المجموعة", clients: "عملاؤنا", heritage: "قصتنا", careers: "انضم إلى فريقنا" },
    contact: { title: "اتصل بنا", subject: "الموضوع", first: "الاسم الأول", last: "اسم العائلة", email: "البريد الإلكتروني", phone: "الهاتف", interest: "مجال الاهتمام", message: "الرسالة", privacy: "تُستخدم بياناتك فقط للرد على استفسارك." },
    footer: { rights: "جميع الحقوق محفوظة.", certified: "حاصلة على شهادة الأيزو" },
  },
} as const;
export const tr = (l: Locale) => dict[l];
