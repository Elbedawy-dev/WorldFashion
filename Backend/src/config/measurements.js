const MEASUREMENTS_BY_TYPE = {
  shirt: ["chest", "length", "shoulder", "sleeve"],
  pants: ["waist", "length", "hip", "inseam"],
  dress: ["chest", "waist", "hip", "length"],
  jacket: ["chest", "length", "shoulder", "sleeve"],
  shoes: ["footLength"],
  accessory: [],
};

const MEASUREMENT_UNIT = "cm";

const MEASUREMENT_LABELS = Object.freeze({
  chest: Object.freeze({ ar: "محيط الصدر", en: "Chest", unit: MEASUREMENT_UNIT }),
  length: Object.freeze({ ar: "الطول", en: "Length", unit: MEASUREMENT_UNIT }),
  shoulder: Object.freeze({ ar: "عرض الكتف", en: "Shoulder", unit: MEASUREMENT_UNIT }),
  sleeve: Object.freeze({ ar: "طول الكم", en: "Sleeve", unit: MEASUREMENT_UNIT }),
  waist: Object.freeze({ ar: "محيط الخصر", en: "Waist", unit: MEASUREMENT_UNIT }),
  hip: Object.freeze({ ar: "محيط الأرداف", en: "Hip", unit: MEASUREMENT_UNIT }),
  inseam: Object.freeze({ ar: "الطول الداخلي", en: "Inseam", unit: MEASUREMENT_UNIT }),
  footLength: Object.freeze({ ar: "طول القدم", en: "Foot Length", unit: MEASUREMENT_UNIT }),
});

const PRODUCT_TYPE_LABELS = Object.freeze({
  shirt: Object.freeze({ ar: "قميص / بلوزة", en: "Shirt" }),
  pants: Object.freeze({ ar: "بنطلون", en: "Pants" }),
  dress: Object.freeze({ ar: "فستان", en: "Dress" }),
  jacket: Object.freeze({ ar: "جاكيت", en: "Jacket" }),
  shoes: Object.freeze({ ar: "أحذية", en: "Shoes" }),
  accessory: Object.freeze({ ar: "إكسسوارات", en: "Accessory" }),
});

const PRODUCT_TYPES = Object.freeze(Object.keys(MEASUREMENTS_BY_TYPE));
const AUDIENCES = Object.freeze(["men", "women", "kids", "unisex"]);
const FIT_NOTES = Object.freeze(["tight", "regular", "loose"]);
const PRODUCT_STATUSES = Object.freeze(["draft", "published", "archived"]);

function requiredMeasurements(productType) {
  return MEASUREMENTS_BY_TYPE[productType] || [];
}

function productTypeEnum() {
  return [PRODUCT_TYPES[0], ...PRODUCT_TYPES.slice(1)];
}

module.exports = {
  MEASUREMENTS_BY_TYPE,
  MEASUREMENT_UNIT,
  MEASUREMENT_LABELS,
  PRODUCT_TYPE_LABELS,
  PRODUCT_TYPES,
  AUDIENCES,
  FIT_NOTES,
  PRODUCT_STATUSES,
  requiredMeasurements,
  productTypeEnum,
};
