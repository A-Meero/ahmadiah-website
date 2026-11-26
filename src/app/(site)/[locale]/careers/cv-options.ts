/** Choices on the "Upload your CV" form. The English value is what gets stored (and filtered on in the admin). */
export const CV_AREAS = [
  { en: "Civil / structural engineering", ar: "الهندسة المدنية والإنشائية" },
  { en: "MEP (mechanical, electrical, plumbing)", ar: "الأعمال الكهربائية والميكانيكية" },
  { en: "Oil & gas", ar: "النفط والغاز" },
  { en: "Project management & planning", ar: "إدارة المشاريع والتخطيط" },
  { en: "Quantity surveying & contracts", ar: "حساب الكميات والعقود" },
  { en: "Health, safety & environment (HSE)", ar: "الصحة والسلامة والبيئة" },
  { en: "Site supervision & construction", ar: "الإشراف على المواقع والتنفيذ" },
  { en: "Procurement & logistics", ar: "المشتريات والخدمات اللوجستية" },
  { en: "Finance & accounting", ar: "المالية والمحاسبة" },
  { en: "HR & administration", ar: "الموارد البشرية والإدارة" },
  { en: "IT", ar: "تقنية المعلومات" },
  { en: "Other", ar: "أخرى" },
] as const;

export const CV_EXPERIENCE = [
  { en: "Fresh graduate / student", ar: "حديث التخرج / طالب" },
  { en: "1-3 years", ar: "١-٣ سنوات" },
  { en: "4-7 years", ar: "٤-٧ سنوات" },
  { en: "8-15 years", ar: "٨-١٥ سنة" },
  { en: "More than 15 years", ar: "أكثر من ١٥ سنة" },
] as const;

/** labels of the two answers stored with every general CV (used by the admin filters) */
export const CV_AREA_LABEL = "Area of interest";
export const CV_EXPERIENCE_LABEL = "Years of experience";
