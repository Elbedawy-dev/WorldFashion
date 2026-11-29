const mongoose = require("mongoose");
const env = require("../src/config/env");
const connectDb = require("../src/config/db");
const User = require("../src/models/User");
const Shop = require("../src/models/Shop");
const Product = require("../src/models/Product");
const Offer = require("../src/models/Offer");
const Coupon = require("../src/models/Coupon");

if (process.env.NODE_ENV === "production" || env.NODE_ENV === "production") {
  console.error("seedDemo is development only and refuses to run in production!");
  process.exit(1);
}

async function upsertUser(data) {
  let user = await User.findOne({ email: data.email.toLowerCase() });
  if (user) {
    user.name = data.name;
    user.phone = data.phone;
    user.role = data.role;
    user.isActive = true;
    if (data.password) {
      user.password = data.password;
    }
    await user.save();
    return user;
  }
  user = await User.create(data);
  return user;
}

async function upsertShop(ownerId, shopData) {
  let shop = await Shop.findOne({ owner: ownerId });
  if (shop) {
    Object.assign(shop, shopData);
    await shop.save();
    return shop;
  }
  shop = await Shop.create({
    owner: ownerId,
    ...shopData,
  });
  return shop;
}

async function upsertProduct(shopId, productData) {
  let product = await Product.findOne({
    shop: shopId,
    "name.en": productData.name.en,
  });
  if (product) {
    Object.assign(product, productData);
    await product.save();
    return product;
  }
  product = await Product.create({
    shop: shopId,
    ...productData,
  });
  return product;
}

async function seedDemo() {
  console.log("Connecting to database...");
  await connectDb();
  console.log("Connected successfully.");

  // 1. Admin user from env
  console.log("Seeding Admin user...");
  const adminEmail = (env.ADMIN_EMAIL || "admin@worldfashion.local").toLowerCase();
  const admin = await upsertUser({
    name: env.ADMIN_NAME || "System Admin",
    email: adminEmail,
    phone: env.ADMIN_PHONE || "01000000000",
    password: env.ADMIN_PASSWORD || "AdminPass123!",
    role: "admin",
  });
  console.log(`Admin ready: ${admin.email}`);

  // 2. Customers
  console.log("Seeding 2 Customers...");
  const customer1 = await upsertUser({
    name: "Sara Ibrahim",
    email: "customer.sara@worldfashion.local",
    phone: "01044444444",
    password: "Password123!",
    role: "customer",
  });

  const customer2 = await upsertUser({
    name: "Ahmed Youssef",
    email: "customer.ahmed@worldfashion.local",
    phone: "01055555555",
    password: "Password123!",
    role: "customer",
  });
  console.log(`Customers ready: ${customer1.email}, ${customer2.email}`);

  // 3. Merchants & Shops
  console.log("Seeding 3 Approved Merchants & Shops...");
  const merchant1 = await upsertUser({
    name: "Karim Farouk",
    email: "merchant.cairo@worldfashion.local",
    phone: "01011111111",
    password: "Password123!",
    role: "merchant",
  });

  const shop1 = await upsertShop(merchant1._id, {
    name: { ar: "دار الفخامة للأزياء", en: "Dar Al-Fakhama Fashion" },
    description: {
      ar: "أرقى الفساتين والملابس النسائية الفاخرة للمناسبات وكل يوم",
      en: "Finest evening gowns and luxury women fashion for all occasions",
    },
    phone: "01011111111",
    address: {
      city: "Cairo",
      area: "Zamalek",
      street: "26th of July St",
    },
    status: "approved",
    delivery: {
      enabled: true,
      fee: 35,
      notes: "Express delivery across Greater Cairo within 24-48 hours",
    },
    returns: {
      windowDays: 14,
      conditions: "Must be unworn, undamaged, with original tags intact",
      shippingPaidBy: "shop",
    },
    commission: {
      rate: 0.1,
      exempt: false,
    },
    creditLimit: 2500,
    images: {
      logo: { url: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=300", publicId: "demo/logo_shop1" },
      cover: { url: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200", publicId: "demo/cover_shop1" },
      gallery: [
        { url: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=600", publicId: "demo/g1_shop1" },
      ],
    },
  });

  const merchant2 = await upsertUser({
    name: "Sherif Mansour",
    email: "merchant.alex@worldfashion.local",
    phone: "01022222222",
    password: "Password123!",
    role: "merchant",
  });

  const shop2 = await upsertShop(merchant2._id, {
    name: { ar: "ألكس كاجوال وير", en: "Alex Casual Wear" },
    description: {
      ar: "أحدث صيحات الملابس الرجالية والشبابية العصرية عالية الجودة",
      en: "Trendy men streetwear, premium hoodies, jackets, and casual wear",
    },
    phone: "01022222222",
    address: {
      city: "Alexandria",
      area: "Gleem",
      street: "Corniche St",
    },
    status: "approved",
    delivery: {
      enabled: true,
      fee: 40,
      notes: "Delivery available across Alexandria and neighbouring cities",
    },
    returns: {
      windowDays: 7,
      conditions: "Item in brand new condition with original receipt",
      shippingPaidBy: "customer",
    },
    commission: {
      rate: 0.1,
      exempt: false,
    },
    creditLimit: 2000,
    images: {
      logo: { url: "https://images.unsplash.com/photo-1529720317453-c8da503f2051?w=300", publicId: "demo/logo_shop2" },
      cover: { url: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=1200", publicId: "demo/cover_shop2" },
      gallery: [
        { url: "https://images.unsplash.com/photo-1516257984-b1b4d707412e?w=600", publicId: "demo/g1_shop2" },
      ],
    },
  });

  const merchant3 = await upsertUser({
    name: "Tamer Nabil",
    email: "merchant.giza@worldfashion.local",
    phone: "01033333333",
    password: "Password123!",
    role: "merchant",
  });

  const shop3 = await upsertShop(merchant3._id, {
    name: { ar: "جيزة تريندز كيدز", en: "Giza Trends Kids" },
    description: {
      ar: "ملابس أنيقة ومريحة لجميع الأعمار من أطفال وشباب",
      en: "Comfortable, trendy and durable fashion for children and teens",
    },
    phone: "01033333333",
    address: {
      city: "Giza",
      area: "Dokki",
      street: "Mossadak St",
    },
    status: "approved",
    delivery: {
      enabled: false,
      fee: 0,
      notes: "In-store pickup only",
    },
    returns: {
      windowDays: 7,
      conditions: "Original tags and unworn items only",
      shippingPaidBy: "shop",
    },
    commission: {
      rate: 0.1,
      exempt: false,
    },
    creditLimit: 1500,
    images: {
      logo: { url: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=300", publicId: "demo/logo_shop3" },
      cover: { url: "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=1200", publicId: "demo/cover_shop3" },
      gallery: [
        { url: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600", publicId: "demo/g1_shop3" },
      ],
    },
  });
  console.log("Shops ready: 3 approved shops.");

  // 4. Seed 8 products each (24 products total)
  console.log("Seeding 8 products per shop (24 total)...");

  // Shop 1 Products (Women's dresses, shirts, pants, jackets, shoes, accessories)
  const shop1Products = [
    {
      name: { ar: "فستان سهرة كلاسيكي مطرز", en: "Embroidered Evening Dress" },
      description: { ar: "فستان سهرة راقي بقماش الشيفون المطرز بحرفية", en: "Elegant chiffon evening dress with delicate embroidery" },
      productType: "dress",
      category: "dresses-evening",
      audience: "women",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Navy", size: "M", price: 1200, costPrice: 800, stock: 12, sku: "DR-01-NAVY-M", measurements: { chest: 92, waist: 74, hip: 98, length: 140 } },
        { color: "Navy", size: "L", price: 1200, costPrice: 800, stock: 8, sku: "DR-01-NAVY-L", measurements: { chest: 98, waist: 80, hip: 104, length: 142 } },
        { color: "Black", size: "M", price: 1250, costPrice: 820, stock: 10, sku: "DR-01-BLK-M", measurements: { chest: 92, waist: 74, hip: 98, length: 140 } },
      ],
    },
    {
      name: { ar: "فستان صيفي فلورال ناعم", en: "Floral Summer Day Dress" },
      description: { ar: "فستان صيفي خفيف ومريح بنقشة زهور منعشة", en: "Lightweight, breathable floral day dress for summer" },
      productType: "dress",
      category: "dresses-evening",
      audience: "women",
      fitNote: "loose",
      images: ["https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Floral Red", size: "S", price: 650, costPrice: 400, stock: 15, sku: "DR-02-RED-S", measurements: { chest: 88, waist: 68, hip: 92, length: 110 } },
        { color: "Floral Red", size: "M", price: 650, costPrice: 400, stock: 15, sku: "DR-02-RED-M", measurements: { chest: 92, waist: 72, hip: 96, length: 112 } },
      ],
    },
    {
      name: { ar: "قميص حرير نسائي رسمي", en: "Silk Formal Blouse" },
      description: { ar: "بلوزة من الحرير الناعم مناسبة للعمل والمناسبات الرسمية", en: "Soft silk formal blouse perfect for office and chic events" },
      productType: "shirt",
      category: "shirts-blouses",
      audience: "women",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1598554747436-c9293d6a588f?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Off-White", size: "M", price: 550, costPrice: 350, stock: 20, sku: "SH-01-WHT-M", measurements: { chest: 94, length: 68, shoulder: 40, sleeve: 60 } },
        { color: "Off-White", size: "L", price: 550, costPrice: 350, stock: 14, sku: "SH-01-WHT-L", measurements: { chest: 100, length: 70, shoulder: 42, sleeve: 61 } },
      ],
    },
    {
      name: { ar: "بنطلون بالازو نسائي كريب", en: "Crepe Palazzo Trousers" },
      description: { ar: "بنطلون واسع وأنيق بقماش الكريب الفاخر ومطاط مريح", en: "High-waist wide-leg crepe palazzo pants with elastic comfort" },
      productType: "pants",
      category: "pants-skirts",
      audience: "women",
      fitNote: "loose",
      images: ["https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Beige", size: "M", price: 480, costPrice: 300, stock: 18, sku: "PT-01-BGE-M", measurements: { waist: 70, length: 104, hip: 102, inseam: 76 } },
        { color: "Black", size: "M", price: 480, costPrice: 300, stock: 22, sku: "PT-01-BLK-M", measurements: { waist: 70, length: 104, hip: 102, inseam: 76 } },
      ],
    },
    {
      name: { ar: "بليزر نسائي كلاسيكي طويل", en: "Tailored Long Blazer" },
      description: { ar: "بليزر عصري وقصة مستقيمة بتفاصيل أنيقة", en: "Sophisticated long blazer with tailored fit and dual flap pockets" },
      productType: "jacket",
      category: "jackets-coats",
      audience: "women",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1548624313-0396c75e4b1a?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Camel", size: "M", price: 950, costPrice: 620, stock: 10, sku: "JK-01-CAM-M", measurements: { chest: 96, length: 76, shoulder: 41, sleeve: 62 } },
        { color: "Camel", size: "L", price: 950, costPrice: 620, stock: 7, sku: "JK-01-CAM-L", measurements: { chest: 102, length: 78, shoulder: 43, sleeve: 63 } },
      ],
    },
    {
      name: { ar: "حذاء كعب عالي كلاسيكي جلدي", en: "Classic Leather Pumps" },
      description: { ar: "حذاء كعب رفيع بارتفاع 7 سم من الجلد الطبيعي", en: "Timeless genuine leather pumps with cushioned insole and 7cm heel" },
      productType: "shoes",
      category: "shoes",
      audience: "women",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Nude", size: "38", price: 850, costPrice: 550, stock: 8, sku: "SH-01-NUD-38", measurements: { footLength: 24.5 } },
        { color: "Nude", size: "39", price: 850, costPrice: 550, stock: 9, sku: "SH-01-NUD-39", measurements: { footLength: 25.2 } },
      ],
    },
    {
      name: { ar: "حقيبة يد جلدية فاخرة", en: "Luxury Leather Handbag" },
      description: { ar: "حقيبة يد نسائية جلدية واسعة بحزام كتف قابل للتعديل", en: "Roomy leather tote handbag with adjustable crossbody shoulder strap" },
      productType: "accessory",
      category: "bags-accessories",
      audience: "women",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Tan Brown", size: "One Size", price: 790, costPrice: 480, stock: 16, sku: "AC-01-TAN-OS", measurements: {} },
      ],
    },
    {
      name: { ar: "شال كشمير دافئ مطرز", en: "Embroidered Cashmere Scarf" },
      description: { ar: "شال شتوي دافئ وخفيف من الكشمير الطبيعي الناعم", en: "Ultra-soft winter cashmere blend scarf with artisanal tassels" },
      productType: "accessory",
      category: "bags-accessories",
      audience: "women",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Burgundy", size: "One Size", price: 320, costPrice: 190, stock: 25, sku: "AC-02-BUR-OS", measurements: {} },
      ],
    },
  ];

  // Shop 2 Products (Men's casual shirts, pants, jackets, shoes, hoodies)
  const shop2Products = [
    {
      name: { ar: "قميص أكسفورد قطن كاجوال", en: "Men's Cotton Oxford Shirt" },
      description: { ar: "قميص قطني 100% عملي ومريح للمشاوير والعمل اليومي", en: "Durable 100% cotton Oxford shirt with button-down collar" },
      productType: "shirt",
      category: "shirts",
      audience: "men",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Sky Blue", size: "L", price: 420, costPrice: 260, stock: 30, sku: "MSH-01-BLU-L", measurements: { chest: 108, length: 75, shoulder: 47, sleeve: 65 } },
        { color: "Sky Blue", size: "XL", price: 420, costPrice: 260, stock: 20, sku: "MSH-01-BLU-XL", measurements: { chest: 114, length: 77, shoulder: 49, sleeve: 66 } },
        { color: "White", size: "L", price: 420, costPrice: 260, stock: 25, sku: "MSH-01-WHT-L", measurements: { chest: 108, length: 75, shoulder: 47, sleeve: 65 } },
      ],
    },
    {
      name: { ar: "قميص كتان صيفي مريح", en: "Men's Relaxed Linen Shirt" },
      description: { ar: "قميص كتان صيفي بارد بقصة فضفاضة مريحة", en: "Breathable pure linen shirt for sunny coastal days" },
      productType: "shirt",
      category: "shirts",
      audience: "men",
      fitNote: "loose",
      images: ["https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Olive Green", size: "M", price: 480, costPrice: 290, stock: 15, sku: "MSH-02-OLV-M", measurements: { chest: 104, length: 73, shoulder: 45, sleeve: 64 } },
        { color: "Olive Green", size: "L", price: 480, costPrice: 290, stock: 15, sku: "MSH-02-OLV-L", measurements: { chest: 110, length: 75, shoulder: 47, sleeve: 65 } },
      ],
    },
    {
      name: { ar: "بنطلون شينو كاجوال ستريتش", en: "Stretch Slim Chino Pants" },
      description: { ar: "بنطلون شينو مرن وأنيق للإطلالات الكاجوال والرسمية", en: "Comfort-stretch cotton chino trousers with tailored taper" },
      productType: "pants",
      category: "pants",
      audience: "men",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Khaki", size: "32", price: 490, costPrice: 310, stock: 18, sku: "MPT-01-KHK-32", measurements: { waist: 82, length: 104, hip: 98, inseam: 80 } },
        { color: "Khaki", size: "34", price: 490, costPrice: 310, stock: 18, sku: "MPT-01-KHK-34", measurements: { waist: 86, length: 105, hip: 102, inseam: 81 } },
      ],
    },
    {
      name: { ar: "بنطلون جينز أزرق داكن", en: "Dark Indigo Denim Jeans" },
      description: { ar: "جينز عصري متين بقصة مستقيمة ومظهر كلاسيكي", en: "Heavyweight straight-fit raw look denim jeans" },
      productType: "pants",
      category: "pants",
      audience: "men",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1542272604-780c96856592?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Dark Blue", size: "32", price: 540, costPrice: 340, stock: 22, sku: "MPT-02-BLU-32", measurements: { waist: 83, length: 104, hip: 99, inseam: 80 } },
        { color: "Dark Blue", size: "34", price: 540, costPrice: 340, stock: 20, sku: "MPT-02-BLU-34", measurements: { waist: 87, length: 105, hip: 103, inseam: 81 } },
      ],
    },
    {
      name: { ar: "جاكيت بومبر جلدي عصري", en: "Urban Leather Bomber Jacket" },
      description: { ar: "جاكيت بومبر دافئ ومقاوم للرياح بتصميم أنيق وعصري", en: "Sleek faux leather bomber jacket with ribbed cuffs and fleece lining" },
      productType: "jacket",
      category: "jackets",
      audience: "men",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Black", size: "L", price: 980, costPrice: 650, stock: 12, sku: "MJK-01-BLK-L", measurements: { chest: 114, length: 70, shoulder: 48, sleeve: 66 } },
        { color: "Black", size: "XL", price: 980, costPrice: 650, stock: 9, sku: "MJK-01-BLK-XL", measurements: { chest: 120, length: 72, shoulder: 50, sleeve: 67 } },
      ],
    },
    {
      name: { ar: "جاكيت جينز رجالي بتصميم أصيل", en: "Classic Trucker Denim Jacket" },
      description: { ar: "جاكيت جينز متين بجيوب أمامية وأزرار معدنية", en: "Durable cotton denim trucker jacket with buttoned chest pockets" },
      productType: "jacket",
      category: "jackets",
      audience: "men",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Medium Blue", size: "L", price: 750, costPrice: 480, stock: 14, sku: "MJK-02-BLU-L", measurements: { chest: 112, length: 68, shoulder: 47, sleeve: 65 } },
      ],
    },
    {
      name: { ar: "سنيكرز جلدي أبيض مريح", en: "Minimalist White Leather Sneakers" },
      description: { ar: "حذاء رياضي كاجوال من الجلد الأبيض بتصميم بسيط وعصري", en: "Clean low-top white sneakers with vulcanized rubber sole" },
      productType: "shoes",
      category: "shoes",
      audience: "men",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "White", size: "42", price: 690, costPrice: 420, stock: 15, sku: "MSH-01-WHT-42", measurements: { footLength: 26.8 } },
        { color: "White", size: "43", price: 690, costPrice: 420, stock: 16, sku: "MSH-01-WHT-43", measurements: { footLength: 27.5 } },
      ],
    },
    {
      name: { ar: "حزام جلد طبيعي بإبزيم معدني", en: "Full-Grain Leather Belt" },
      description: { ar: "حزام رجالي متين من الجلد الطبيعي الأصلي", en: "Handcrafted full-grain leather belt with antique silver buckle" },
      productType: "accessory",
      category: "bags-accessories",
      audience: "men",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Dark Brown", size: "110cm", price: 240, costPrice: 140, stock: 35, sku: "MAC-01-BRN-110", measurements: {} },
      ],
    },
  ];

  // Shop 3 Products (Kids and teens fashion)
  const shop3Products = [
    {
      name: { ar: "قميص كاروهات قطني للأطفال", en: "Kids Plaid Cotton Shirt" },
      description: { ar: "قميص قطن ناعم ومريح للأطفال بنقشة كاروهات مرحة", en: "100% soft cotton plaid long sleeve button-up for kids" },
      productType: "shirt",
      category: "kids",
      audience: "kids",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Red/Navy", size: "6Y", price: 280, costPrice: 170, stock: 15, sku: "KSH-01-RED-6Y", measurements: { chest: 68, length: 48, shoulder: 29, sleeve: 40 } },
        { color: "Red/Navy", size: "8Y", price: 280, costPrice: 170, stock: 15, sku: "KSH-01-RED-8Y", measurements: { chest: 72, length: 52, shoulder: 31, sleeve: 44 } },
      ],
    },
    {
      name: { ar: "تيشيرت بولو ولادي أنيق", en: "Boys Pique Polo Shirt" },
      description: { ar: "تيشيرت بولو قطن بيكيه متين بياقة مريحة وألوان مميزة", en: "Classic breathable pique polo shirt with embroidered chest icon" },
      productType: "shirt",
      category: "kids",
      audience: "kids",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Royal Blue", size: "8Y", price: 230, costPrice: 140, stock: 20, sku: "KSH-02-BLU-8Y", measurements: { chest: 70, length: 50, shoulder: 30, sleeve: 16 } },
        { color: "Royal Blue", size: "10Y", price: 230, costPrice: 140, stock: 20, sku: "KSH-02-BLU-10Y", measurements: { chest: 74, length: 54, shoulder: 32, sleeve: 17 } },
      ],
    },
    {
      name: { ar: "فستان بناتي ربيعي قطني", en: "Girls Cotton Twirl Dress" },
      description: { ar: "فستان بناتي ناعم كشكش بألوان ربيعية جذابة", en: "Cute twirl-ready flared cotton dress for everyday play and parties" },
      productType: "dress",
      category: "kids",
      audience: "kids",
      fitNote: "loose",
      images: ["https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Pastel Pink", size: "6Y", price: 320, costPrice: 190, stock: 12, sku: "KDR-01-PNK-6Y", measurements: { chest: 64, waist: 60, hip: 68, length: 65 } },
        { color: "Pastel Pink", size: "8Y", price: 320, costPrice: 190, stock: 14, sku: "KDR-01-PNK-8Y", measurements: { chest: 68, waist: 64, hip: 72, length: 72 } },
      ],
    },
    {
      name: { ar: "بنطلون جوجر رياضي للأطفال", en: "Kids Fleece Jogger Pants" },
      description: { ar: "بنطلون رياضي مبطن خفيف بحزام مطاطي وأساور كاحل", en: "Cozy cotton-fleece sweatpants with elastic drawstring waist" },
      productType: "pants",
      category: "kids",
      audience: "kids",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Heather Grey", size: "8Y", price: 260, costPrice: 160, stock: 18, sku: "KPT-01-GRY-8Y", measurements: { waist: 58, length: 74, hip: 72, inseam: 54 } },
        { color: "Heather Grey", size: "10Y", price: 260, costPrice: 160, stock: 18, sku: "KPT-01-GRY-10Y", measurements: { waist: 62, length: 80, hip: 76, inseam: 60 } },
      ],
    },
    {
      name: { ar: "بنطلون جينز مطاطي مريح للأولاد", en: "Kids Easy-Fit Stretch Jeans" },
      description: { ar: "جينز متين ومقاوم للعب اليومي بمطاط داخلي قابل للتعديل", en: "Reinforced knee stretch denim pants with adjustable inner waistband" },
      productType: "pants",
      category: "kids",
      audience: "kids",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1519457431-44ccd64a579b?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Mid Blue", size: "8Y", price: 310, costPrice: 190, stock: 15, sku: "KPT-02-BLU-8Y", measurements: { waist: 60, length: 76, hip: 74, inseam: 56 } },
      ],
    },
    {
      name: { ar: "جاكيت بامب شتوي مبطن للأطفال", en: "Kids Puffer Winter Jacket" },
      description: { ar: "جاكيت ووتربروف مبطن بغطاء رأس لحماية دافئة من المطر والبرد", en: "Warm water-resistant hooded puffer coat with zipper pockets" },
      productType: "jacket",
      category: "kids",
      audience: "kids",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1544717305-2782549b5136?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Yellow", size: "8Y", price: 580, costPrice: 380, stock: 10, sku: "KJK-01-YEL-8Y", measurements: { chest: 80, length: 54, shoulder: 34, sleeve: 46 } },
        { color: "Yellow", size: "10Y", price: 580, costPrice: 380, stock: 10, sku: "KJK-01-YEL-10Y", measurements: { chest: 84, length: 58, shoulder: 36, sleeve: 50 } },
      ],
    },
    {
      name: { ar: "سنيكرز أطفال رياضي بشريط فيلكرو", en: "Kids Velcro Running Sneakers" },
      description: { ar: "حذاء رياضي خفيف ومريح بنعل مرن يسهل ارتداؤه", en: "Lightweight flexible trainers with dual hook-and-loop velcro straps" },
      productType: "shoes",
      category: "shoes",
      audience: "kids",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Navy/Orange", size: "32", price: 390, costPrice: 240, stock: 14, sku: "KSH-01-NAV-32", measurements: { footLength: 20.0 } },
        { color: "Navy/Orange", size: "34", price: 390, costPrice: 240, stock: 14, sku: "KSH-01-NAV-34", measurements: { footLength: 21.5 } },
      ],
    },
    {
      name: { ar: "قبعة صوفية وقفازات أطفال", en: "Kids Beanie & Gloves Set" },
      description: { ar: "طقم شتوي أنيق من الصوف الناعم قبعة وقفازات متناسقة", en: "Matching soft ribbed knit beanie and gloves winter bundle" },
      productType: "accessory",
      category: "kids",
      audience: "kids",
      fitNote: "regular",
      images: ["https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=600"],
      status: "published",
      returnable: true,
      variants: [
        { color: "Red", size: "One Size", price: 160, costPrice: 90, stock: 30, sku: "KAC-01-RED-OS", measurements: {} },
      ],
    },
  ];

  for (const item of shop1Products) {
    await upsertProduct(shop1._id, item);
  }
  for (const item of shop2Products) {
    await upsertProduct(shop2._id, item);
  }
  for (const item of shop3Products) {
    await upsertProduct(shop3._id, item);
  }
  console.log("Products ready: 24 total products across 3 shops.");

  // 5. Offers & Coupons
  console.log("Seeding Offers & Coupons...");
  const now = new Date();
  const startsAt = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const endsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  // Offer 1 for Shop 1
  let offer1 = await Offer.findOne({ shop: shop1._id, name: "Summer Dress Sale" });
  if (!offer1) {
    await Offer.create({
      shop: shop1._id,
      name: "Summer Dress Sale",
      type: "percent",
      value: 15,
      scope: "all",
      startsAt,
      endsAt,
      isActive: true,
    });
  }

  // Offer 2 for Shop 2
  let offer2 = await Offer.findOne({ shop: shop2._id, name: "Alex Flash Discount" });
  if (!offer2) {
    await Offer.create({
      shop: shop2._id,
      name: "Alex Flash Discount",
      type: "fixed",
      value: 50,
      scope: "all",
      startsAt,
      endsAt,
      isActive: true,
    });
  }

  // Coupon for Shop 1
  let coupon = await Coupon.findOne({ shop: shop1._id, code: "WELCOME10" });
  if (!coupon) {
    await Coupon.create({
      shop: shop1._id,
      code: "WELCOME10",
      type: "percent",
      value: 10,
      minOrder: 200,
      usageLimit: 100,
      perUserLimit: 1,
      usedCount: 0,
      startsAt,
      expiresAt: endsAt,
      isActive: true,
    });
  }
  console.log("Offers & Coupon ready: 2 offers, 1 coupon (WELCOME10).");

  console.log("\n========================================================");
  console.log("Demo Seeding completed successfully!");
  console.log(`Admin Email: ${admin.email}`);
  console.log(`Merchant 1: ${merchant1.email} (Shop: ${shop1.name.en})`);
  console.log(`Merchant 2: ${merchant2.email} (Shop: ${shop2.name.en})`);
  console.log(`Merchant 3: ${merchant3.email} (Shop: ${shop3.name.en})`);
  console.log(`Customer 1: ${customer1.email}`);
  console.log(`Customer 2: ${customer2.email}`);
  console.log("Coupon Code: WELCOME10 (for Dar Al-Fakhama Fashion)");
  console.log("========================================================\n");

  process.exit(0);
}

seedDemo().catch((err) => {
  console.error("Seed demo failed:", err);
  process.exit(1);
});

