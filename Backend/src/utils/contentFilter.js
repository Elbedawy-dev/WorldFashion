function normalizeText(text) {
  if (!text || typeof text !== "string") return "";

  // 1. Convert Arabic-Indic and Persian digits to ASCII
  const arabicIndic = "٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹";
  const ascii = "01234567890123456789";
  let normalized = text.replace(/[٠-٩۰-۹]/g, (ch) => {
    const idx = arabicIndic.indexOf(ch);
    return idx !== -1 ? ascii[idx] : ch;
  });

  // 2. Strip zero-width chars
  normalized = normalized.replace(/[\u200B-\u200D\uFEFF\u00AD]/g, "");

  // 3. Lowercase
  normalized = normalized.toLowerCase();

  // 4. Remove spaces/dots/dashes/underscores BETWEEN digits
  while (/(\d)[\s._\-]+(?=\d)/.test(normalized)) {
    normalized = normalized.replace(/(\d)[\s._\-]+(?=\d)/g, "$1");
  }

  return normalized;
}

const FILTER_RULES = [
  {
    code: "EMAIL",
    regex: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\b[a-z0-9._%+-]+\s*(?:@|\bat\b)\s*[a-z0-9.-]+\s*(?:\.|\bdot\b)\s*[a-z]{2,}/,
  },
  {
    code: "PHONE_NUMBER",
    regex: /(?:(?:\+|00)20\s*|0)?1[0125]\d{8}\b|\b\d{9,}\b/,
  },
  {
    code: "URL",
    regex: /https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|eg|shop|store|online|site|app|link|xyz|io|me)\b|(?:\.|\bdot\s*)(?:com|net|org|eg|shop|store)\b|دوت\s*كوم/,
  },
  {
    code: "SOCIAL_HANDLE",
    regex: /@[\w.]{3,}/,
  },
  {
    code: "EXTERNAL_APP",
    regex: /(?:whatsapp|واتساب|واتس|telegram|تليجرام|تيليجرام|messenger|فيسبوك|facebook|انستا|instagram)[\s\S]{0,25}(?:(?:\+|00)?\d{3,}|@[\w.]+|t\.me|wa\.me|fb\.com|ig\b)/,
  },
];

function checkMessage(text) {
  if (!text || typeof text !== "string") {
    return { allowed: true, reasonCode: null };
  }

  const normalized = normalizeText(text);

  for (const rule of FILTER_RULES) {
    if (rule.regex.test(normalized)) {
      return {
        allowed: false,
        reasonCode: rule.code,
      };
    }
  }

  return {
    allowed: true,
    reasonCode: null,
  };
}

module.exports = {
  normalizeText,
  checkMessage,
  FILTER_RULES,
};
