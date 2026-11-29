const { checkMessage } = require("../src/utils/contentFilter");

const testCases = [
  // Allowed cases
  { text: "السعر 1500 جنيه والمقاس 42 متوفر في المحل", expected: true, desc: "Price 1500 EGP and size 42" },
  { text: "القطعة سعرها 350 ج ومقاس L", expected: true, desc: "Normal product inquiry" },
  { text: "هل التيشرت متاح بلون أسود مقاس 38؟", expected: true, desc: "Product color and size 38" },
  { text: "التوصيل هيكلف 50 جنيه خلال 24 ساعة", expected: true, desc: "Delivery time and fee" },
  { text: "المحل بيقفل الساعة 10 بالليل", expected: true, desc: "Store closing hour" },
  { text: "شكراً جزيلاً، هعدي استلم الطلب بكرة", expected: true, desc: "Friendly customer reply" },
  { text: "كود المنتج 89412 والكمية 2", expected: true, desc: "Short product code" },

  // Blocked cases: PHONE_NUMBER
  { text: "رقمي 01012345678 كلمني ضروري", expected: false, reason: "PHONE_NUMBER", desc: "Egyptian mobile standard" },
  { text: "رقمي ٠١١٢٣٤٥٦٧٨٩ رن عليا", expected: false, reason: "PHONE_NUMBER", desc: "Arabic-Indic digits mobile" },
  { text: "اتصل بيا على 0 1 2 - 3 4 5 . 6 7 8 9", expected: false, reason: "PHONE_NUMBER", desc: "Obfuscated phone with spaces and dots" },
  { text: "رقم الواتس 00201512345678", expected: false, desc: "International Egypt format" },
  { text: "رقم التليفون 98765432101", expected: false, reason: "PHONE_NUMBER", desc: "9+ digit run" },

  // Blocked cases: URL
  { text: "ادخل على موقعنا https://example.com/shoes", expected: false, reason: "URL", desc: "HTTPS URL" },
  { text: "شوف العروض على www.myshop.store", expected: false, reason: "URL", desc: "WWW URL" },
  { text: "زور موقعنا mybrand dot com", expected: false, reason: "URL", desc: "Dot com spoken form" },

  // Blocked cases: EMAIL
  { text: "ابعتلي التفاصيل على info@brandstore.com", expected: false, reason: "EMAIL", desc: "Standard email" },

  // Blocked cases: SOCIAL_HANDLE
  { text: "تابعنا على انستجرام @brand_fashion", expected: false, desc: "Social handle" },

  // Blocked cases: EXTERNAL_APP
  { text: "كلمنا واتساب 0109999999", expected: false, desc: "WhatsApp keyword with digits" },
  { text: "تابع التيليجرام t.me/mychannel", expected: false, desc: "Telegram link" },
];

let failed = 0;

console.log("Running content filter self-check (19 test cases)...");

testCases.forEach((tc, idx) => {
  const res = checkMessage(tc.text);
  const pass = res.allowed === tc.expected && (!tc.reason || res.reasonCode === tc.reason);
  if (!pass) {
    failed++;
    console.error(
      `❌ Test ${idx + 1} FAILED: "${tc.text}" -> got allowed=${res.allowed}, reason=${res.reasonCode}; expected allowed=${tc.expected}`
    );
  } else {
    console.log(`✅ Test ${idx + 1} PASSED (${tc.desc}) -> allowed=${res.allowed} ${res.reasonCode ? `(${res.reasonCode})` : ""}`);
  }
});

if (failed > 0) {
  console.error(`\nFilter check failed: ${failed} errors.`);
  process.exit(1);
} else {
  console.log("\nAll 19 content filter test cases passed successfully!");
  process.exit(0);
}
