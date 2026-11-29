const CATEGORIES = Object.freeze([
  // Women
  Object.freeze({
    slug: "dresses-evening",
    name: Object.freeze({ ar: "فساتين وسهرة", en: "Dresses & Evening" }),
    audiences: Object.freeze(["women"]),
  }),
  Object.freeze({
    slug: "abayas-jalabiyas",
    name: Object.freeze({ ar: "عبايات وجلابيات", en: "Abayas & Jalabiyas" }),
    audiences: Object.freeze(["women"]),
  }),
  Object.freeze({
    slug: "shirts-blouses",
    name: Object.freeze({ ar: "قمصان وبلوزات", en: "Shirts & Blouses" }),
    audiences: Object.freeze(["women"]),
  }),
  Object.freeze({
    slug: "pants-skirts",
    name: Object.freeze({ ar: "بناطيل وتنانير", en: "Pants & Skirts" }),
    audiences: Object.freeze(["women"]),
  }),
  Object.freeze({
    slug: "jackets-coats",
    name: Object.freeze({ ar: "جاكيتات ومعاطف", en: "Jackets & Coats" }),
    audiences: Object.freeze(["women"]),
  }),
  Object.freeze({
    slug: "sets",
    name: Object.freeze({ ar: "أطقم", en: "Sets" }),
    audiences: Object.freeze(["women"]),
  }),

  // Men
  Object.freeze({
    slug: "shirts",
    name: Object.freeze({ ar: "قمصان", en: "Shirts" }),
    audiences: Object.freeze(["men"]),
  }),
  Object.freeze({
    slug: "pants",
    name: Object.freeze({ ar: "بناطيل", en: "Pants" }),
    audiences: Object.freeze(["men"]),
  }),
  Object.freeze({
    slug: "suits-blazers",
    name: Object.freeze({ ar: "بدل وبليزرات", en: "Suits & Blazers" }),
    audiences: Object.freeze(["men"]),
  }),
  Object.freeze({
    slug: "tshirts-polo",
    name: Object.freeze({ ar: "تيشيرتات وبولو", en: "T-Shirts & Polo" }),
    audiences: Object.freeze(["men"]),
  }),
  Object.freeze({
    slug: "jackets",
    name: Object.freeze({ ar: "جاكيتات", en: "Jackets" }),
    audiences: Object.freeze(["men"]),
  }),

  // Kids, Shoes, Bags & Accessories
  Object.freeze({
    slug: "kids",
    name: Object.freeze({ ar: "أطفال", en: "Kids" }),
    audiences: Object.freeze(["kids"]),
  }),
  Object.freeze({
    slug: "shoes",
    name: Object.freeze({ ar: "أحذية", en: "Shoes" }),
    audiences: Object.freeze(["women", "men", "kids", "unisex"]),
  }),
  Object.freeze({
    slug: "bags-accessories",
    name: Object.freeze({ ar: "حقائب وإكسسوارات", en: "Bags & Accessories" }),
    audiences: Object.freeze(["women", "men", "kids", "unisex"]),
  }),
]);

const CATEGORY_SLUGS = Object.freeze(CATEGORIES.map((c) => c.slug));

function categorySlugEnum() {
  return [CATEGORY_SLUGS[0], ...CATEGORY_SLUGS.slice(1)];
}

function isValidCategory(slug) {
  return CATEGORY_SLUGS.includes(slug);
}

module.exports = {
  CATEGORIES,
  CATEGORY_SLUGS,
  categorySlugEnum,
  isValidCategory,
};
