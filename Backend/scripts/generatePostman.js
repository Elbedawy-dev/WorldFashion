const fs = require("fs");
const path = require("path");

const rootDocsDir = path.resolve(__dirname, "../../docs");
const backendDocsDir = path.resolve(__dirname, "../docs");

for (const dir of [rootDocsDir, backendDocsDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// 1. Environment
const environment = {
  id: "worldfashion-env-dev",
  name: "WorldFashion - Local / Dev",
  values: [
    { key: "baseUrl", value: "http://localhost:5000/api/v1", enabled: true },
    { key: "accessToken", value: "", enabled: true },
    { key: "refreshToken", value: "", enabled: true },
    { key: "adminAccessToken", value: "", enabled: true },
    { key: "adminRefreshToken", value: "", enabled: true },
    { key: "merchantAccessToken", value: "", enabled: true },
    { key: "merchantRefreshToken", value: "", enabled: true },
    { key: "customerAccessToken", value: "", enabled: true },
    { key: "customerRefreshToken", value: "", enabled: true },
    { key: "userId", value: "", enabled: true },
    { key: "shopId", value: "", enabled: true },
    { key: "shopSlug", value: "", enabled: true },
    { key: "productId", value: "", enabled: true },
    { key: "variantId", value: "", enabled: true },
    { key: "addressId", value: "", enabled: true },
    { key: "docId", value: "", enabled: true },
    { key: "galleryPublicId", value: "", enabled: true },
    { key: "otpCode", value: "123456", enabled: true },
    { key: "cartItemId", value: "", enabled: true },
    { key: "orderId", value: "", enabled: true },
    { key: "subOrderId", value: "", enabled: true },
    { key: "conversationId", value: "", enabled: true },
    { key: "returnRequestId", value: "", enabled: true },
    { key: "reportId", value: "", enabled: true },
    { key: "offerId", value: "", enabled: true },
    { key: "couponId", value: "", enabled: true },
    { key: "notificationId", value: "", enabled: true },
    { key: "deviceToken", value: "demo-fcm-token-1234567890", enabled: true }
  ],
  _postman_variable_scope: "environment"
};

// Helper to create request items
function reqItem({ name, method, pathSegments, query = [], body = null, formdata = null, headers = [], auth = null, tests = null, description = "" }) {
  const enabledQuery = query.filter((q) => !q.disabled);
  const urlObj = {
    raw: `{{baseUrl}}/${pathSegments.join("/")}${enabledQuery.length ? "?" + enabledQuery.map(q => `${q.key}=${q.value}`).join("&") : ""}`,
    host: ["{{baseUrl}}"],
    path: pathSegments,
  };
  if (query.length) {
    urlObj.query = query;
  }

  const reqObj = {
    name,
    request: {
      method,
      header: formdata
        ? [...headers]
        : [{ key: "Content-Type", value: "application/json" }, ...headers],
      url: urlObj,
      description
    }
  };

  if (auth) {
    reqObj.request.auth = auth;
  }

  if (formdata) {
    reqObj.request.body = {
      mode: "formdata",
      formdata
    };
  } else if (body) {
    reqObj.request.body = {
      mode: "raw",
      raw: JSON.stringify(body, null, 2),
      options: {
        raw: { language: "json" }
      }
    };
  }

  if (tests) {
    reqObj.event = [
      {
        listen: "test",
        script: {
          exec: Array.isArray(tests) ? tests : [tests],
          type: "text/javascript"
        }
      }
    ];
  }

  return reqObj;
}

const bearerAuthFolder = {
  type: "bearer",
  bearer: [
    {
      key: "token",
      value: "{{accessToken}}",
      type: "string"
    }
  ]
};

const adminAuthFolder = {
  type: "bearer",
  bearer: [
    {
      key: "token",
      value: "{{adminAccessToken}}",
      type: "string"
    }
  ]
};

// Test script helpers
const saveTokenTests = (prefix = "") => `
if (pm.response.code >= 200 && pm.response.code < 300) {
    var res = pm.response.json();
    if (res.data) {
        if (res.data.accessToken) {
            pm.environment.set("accessToken", res.data.accessToken);
            pm.collectionVariables.set("accessToken", res.data.accessToken);
            ${prefix ? `pm.environment.set("${prefix}AccessToken", res.data.accessToken);` : ""}
        }
        if (res.data.refreshToken) {
            pm.environment.set("refreshToken", res.data.refreshToken);
            pm.collectionVariables.set("refreshToken", res.data.refreshToken);
            ${prefix ? `pm.environment.set("${prefix}RefreshToken", res.data.refreshToken);` : ""}
        }
        if (res.data.user && res.data.user.id) {
            pm.environment.set("userId", res.data.user.id);
            pm.collectionVariables.set("userId", res.data.user.id);
        }
    }
}
`;

const collection = {
  info: {
    _postman_id: "worldfashion-api-collection-v1",
    name: "WorldFashion Mall API",
    description: "Complete and ready-to-run Postman collection for WorldFashion multi-vendor clothing mall backend.",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  variable: [
    { key: "baseUrl", value: "http://localhost:5000/api/v1" },
    { key: "accessToken", value: "" },
    { key: "refreshToken", value: "" },
    { key: "adminAccessToken", value: "" },
    { key: "merchantAccessToken", value: "" },
    { key: "customerAccessToken", value: "" },
    { key: "userId", value: "" },
    { key: "shopId", value: "" },
    { key: "shopSlug", value: "" },
    { key: "productId", value: "" },
    { key: "variantId", value: "" },
    { key: "addressId", value: "" },
    { key: "docId", value: "" },
    { key: "galleryPublicId", value: "" },
    { key: "otpCode", value: "123456" },
    { key: "cartItemId", value: "" },
    { key: "orderId", value: "" },
    { key: "subOrderId", value: "" },
    { key: "conversationId", value: "" },
    { key: "returnRequestId", value: "" },
    { key: "reportId", value: "" },
    { key: "offerId", value: "" },
    { key: "couponId", value: "" },
    { key: "notificationId", value: "" },
    { key: "deviceToken", value: "demo-fcm-token-1234567890" }
  ],
  item: [
    // 1. Auth Folder
    {
      name: "1. Auth",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Register Customer",
          method: "POST",
          pathSegments: ["auth", "register"],
          body: {
            name: "Nouran Ali",
            email: "nouran.customer@worldfashion.local",
            phone: "01099887766",
            password: "CustomerPass123!"
          },
          tests: `
if (pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.user) {
        pm.environment.set("userId", res.data.user.id);
        pm.collectionVariables.set("userId", res.data.user.id);
    }
    if (res.data && res.data.accessToken) {
        pm.environment.set("accessToken", res.data.accessToken);
        pm.environment.set("customerAccessToken", res.data.accessToken);
        pm.collectionVariables.set("accessToken", res.data.accessToken);
        pm.collectionVariables.set("customerAccessToken", res.data.accessToken);
    }
    if (res.data && res.data.refreshToken) {
        pm.environment.set("refreshToken", res.data.refreshToken);
        pm.environment.set("customerRefreshToken", res.data.refreshToken);
    }
}
          `
        }),
        reqItem({
          name: "Register Merchant User",
          method: "POST",
          pathSegments: ["auth", "register"],
          body: {
            name: "Hassan Al-Attar",
            email: "hassan.merchant@worldfashion.local",
            phone: "01077665544",
            password: "MerchantPass123!"
          },
          tests: `
if (pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.accessToken) {
        pm.environment.set("merchantAccessToken", res.data.accessToken);
        pm.environment.set("accessToken", res.data.accessToken);
        pm.collectionVariables.set("merchantAccessToken", res.data.accessToken);
        pm.collectionVariables.set("accessToken", res.data.accessToken);
    }
    if (res.data && res.data.refreshToken) {
        pm.environment.set("merchantRefreshToken", res.data.refreshToken);
        pm.environment.set("refreshToken", res.data.refreshToken);
    }
}
          `
        }),
        reqItem({
          name: "Login Admin",
          method: "POST",
          pathSegments: ["auth", "login"],
          body: {
            email: "admin@worldfashion.local",
            password: "changeme123"
          },
          tests: saveTokenTests("admin")
        }),
        reqItem({
          name: "Login Merchant",
          method: "POST",
          pathSegments: ["auth", "login"],
          body: {
            email: "merchant.cairo@worldfashion.local",
            password: "Password123!"
          },
          tests: saveTokenTests("merchant")
        }),
        reqItem({
          name: "Login Customer",
          method: "POST",
          pathSegments: ["auth", "login"],
          body: {
            email: "customer.sara@worldfashion.local",
            password: "Password123!"
          },
          tests: saveTokenTests("customer")
        }),
        reqItem({
          name: "Get Current User Profile (/auth/me)",
          method: "GET",
          pathSegments: ["auth", "me"]
        }),
        reqItem({
          name: "Update My Profile (/auth/me)",
          method: "PATCH",
          pathSegments: ["auth", "me"],
          body: {
            name: "Nouran Ali Updated",
            phone: "01099887766"
          }
        }),
        reqItem({
          name: "Change Password (/auth/change-password)",
          method: "POST",
          pathSegments: ["auth", "change-password"],
          body: {
            currentPassword: "CustomerPass123!",
            newPassword: "NewCustomerPass123!"
          },
          tests: saveTokenTests()
        }),
        reqItem({
          name: "Refresh Token (/auth/refresh)",
          method: "POST",
          pathSegments: ["auth", "refresh"],
          body: {
            refreshToken: "{{refreshToken}}"
          },
          tests: saveTokenTests()
        }),
        reqItem({
          name: "Logout (/auth/logout)",
          method: "POST",
          pathSegments: ["auth", "logout"],
          body: {
            refreshToken: "{{refreshToken}}"
          }
        })
      ]
    },

    // 2. Shops Folder
    {
      name: "2. Shops",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Browse Public Shops (/shops)",
          method: "GET",
          pathSegments: ["shops"],
          query: [
            { key: "q", value: "", disabled: true },
            { key: "city", value: "Cairo", disabled: true },
            { key: "sort", value: "rating" },
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.shops && res.data.shops.length > 0) {
        pm.environment.set("shopId", res.data.shops[0].id);
        pm.collectionVariables.set("shopId", res.data.shops[0].id);
        if (res.data.shops[0].slug) {
            pm.environment.set("shopSlug", res.data.shops[0].slug);
            pm.collectionVariables.set("shopSlug", res.data.shops[0].slug);
        }
    }
}
          `
        }),
        reqItem({
          name: "Apply For Shop",
          method: "POST",
          pathSegments: ["shops", "apply"],
          body: {
            name: { ar: "متجر الياسمين للأزياء", en: "Al-Yasmin Fashion Boutique" },
            description: { ar: "تشكيلة راقية من أحدث الموديلات العصرية", en: "Elegant selection of modern garments" },
            phone: "01077665544",
            address: {
              city: "Cairo",
              area: "Nasr City",
              street: "Abbas El-Akkad St"
            }
          },
          tests: `
if (pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.shop) {
        pm.environment.set("shopId", res.data.shop.id);
        pm.collectionVariables.set("shopId", res.data.shop.id);
        if (res.data.shop.slug) {
            pm.environment.set("shopSlug", res.data.shop.slug);
            pm.collectionVariables.set("shopSlug", res.data.shop.slug);
        }
    }
}
          `
        }),
        reqItem({
          name: "Get My Shop Profile (/shops/me)",
          method: "GET",
          pathSegments: ["shops", "me"],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.shop) {
        pm.environment.set("shopId", res.data.shop.id);
        pm.collectionVariables.set("shopId", res.data.shop.id);
        if (res.data.shop.slug) {
            pm.environment.set("shopSlug", res.data.shop.slug);
            pm.collectionVariables.set("shopSlug", res.data.shop.slug);
        }
    }
}
          `
        }),
        reqItem({
          name: "Edit Shop Application (Pending/Rejected)",
          method: "PATCH",
          pathSegments: ["shops", "me", "application"],
          body: {
            name: { ar: "متجر الياسمين للأزياء المحدث", en: "Al-Yasmin Fashion Updated" },
            description: { ar: "وصف محدث للطلب", en: "Updated application description" },
            phone: "01077665544",
            address: {
              city: "Cairo",
              area: "Nasr City",
              street: "15 Abbas El-Akkad St"
            }
          }
        }),
        reqItem({
          name: "Resubmit Rejected Shop Application",
          method: "POST",
          pathSegments: ["shops", "me", "resubmit"]
        }),
        reqItem({
          name: "Send Shop Phone OTP (/shops/me/phone-otp/send)",
          method: "POST",
          pathSegments: ["shops", "me", "phone-otp", "send"]
        }),
        reqItem({
          name: "Verify Shop Phone OTP (/shops/me/phone-otp/verify)",
          method: "POST",
          pathSegments: ["shops", "me", "phone-otp", "verify"],
          body: {
            code: "{{otpCode}}"
          }
        }),
        reqItem({
          name: "Update Shop Profile, Slug & Working Hours",
          method: "PATCH",
          pathSegments: ["shops", "me", "profile"],
          body: {
            name: { ar: "متجر الياسمين", en: "Al-Yasmin" },
            slug: "al-yasmin-fashion",
            workingHours: [
              { day: 0, open: "10:00", close: "22:00", closed: false },
              { day: 5, closed: true }
            ]
          }
        }),
        reqItem({
          name: "Update Delivery Settings",
          method: "PATCH",
          pathSegments: ["shops", "me", "delivery"],
          body: {
            enabled: true,
            fee: 30,
            notes: "Delivery within 24 hours inside Cairo"
          }
        }),
        reqItem({
          name: "Update Return Policy (/shops/me/returns)",
          method: "PATCH",
          pathSegments: ["shops", "me", "returns"],
          body: {
            windowDays: 14,
            conditions: "Items must be unworn with original tags attached.",
            shippingPaidBy: "shop"
          }
        }),
        reqItem({
          name: "Get My Shop Violations (/shops/me/violations)",
          method: "GET",
          pathSegments: ["shops", "me", "violations"],
          query: [
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        }),
        reqItem({
          name: "Upload Shop Logo",
          method: "PUT",
          pathSegments: ["shops", "me", "images", "logo"],
          formdata: [
            { key: "file", type: "file", src: "" }
          ]
        }),
        reqItem({
          name: "Upload Shop Cover",
          method: "PUT",
          pathSegments: ["shops", "me", "images", "cover"],
          formdata: [
            { key: "file", type: "file", src: "" }
          ]
        }),
        reqItem({
          name: "Add Shop Gallery Image",
          method: "POST",
          pathSegments: ["shops", "me", "images", "gallery"],
          formdata: [
            { key: "file", type: "file", src: "" }
          ]
        }),
        reqItem({
          name: "Delete Shop Gallery Image",
          method: "DELETE",
          pathSegments: ["shops", "me", "images", "gallery", "{{galleryPublicId}}"]
        }),
        reqItem({
          name: "Get My Balance & Debt (/shops/me/balance)",
          method: "GET",
          pathSegments: ["shops", "me", "balance"]
        }),
        reqItem({
          name: "Get My Shop Ledger (/shops/me/ledger)",
          method: "GET",
          pathSegments: ["shops", "me", "ledger"],
          query: [
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        }),
        reqItem({
          name: "Get Public Shop by Slug (/shops/by-slug/:slug)",
          method: "GET",
          pathSegments: ["shops", "by-slug", "{{shopSlug}}"]
        }),
        reqItem({
          name: "Follow Shop (/shops/:id/follow)",
          method: "POST",
          pathSegments: ["shops", "{{shopId}}", "follow"]
        }),
        reqItem({
          name: "Unfollow Shop (/shops/:id/follow)",
          method: "DELETE",
          pathSegments: ["shops", "{{shopId}}", "follow"]
        }),
        reqItem({
          name: "Get Public Shop Details (/shops/:id)",
          method: "GET",
          pathSegments: ["shops", "{{shopId}}"]
        }),
        reqItem({
          name: "Get Public Shop Reviews (/shops/:id/reviews)",
          method: "GET",
          pathSegments: ["shops", "{{shopId}}", "reviews"],
          query: [
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        })
      ]
    },

    // 3. Verification Folder
    {
      name: "3. Verification",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Upload Verification Document",
          method: "POST",
          pathSegments: ["shops", "me", "verification-documents"],
          formdata: [
            { key: "type", value: "commercial_register", type: "text" },
            { key: "consent", value: "true", type: "text" },
            { key: "file", type: "file", src: "" }
          ]
        }),
        reqItem({
          name: "Get My Verification Documents",
          method: "GET",
          pathSegments: ["shops", "me", "verification-documents"]
        })
      ]
    },

    // 4. Products Folder
    {
      name: "4. Products",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Upload Product Image (Merchant)",
          method: "POST",
          pathSegments: ["shop", "products", "images"],
          formdata: [
            { key: "file", type: "file", src: "" }
          ]
        }),
        reqItem({
          name: "Create Product (Merchant)",
          method: "POST",
          pathSegments: ["shop", "products"],
          body: {
            name: { ar: "قميص كاجوال كتان فاخر", en: "Premium Linen Casual Shirt" },
            description: { ar: "قميص صيفي من الكتان الطبيعي الفاخر بقصة عصرية", en: "Breathable natural linen summer shirt with modern fit" },
            productType: "shirt",
            category: "shirts",
            audience: "men",
            fitNote: "regular",
            images: [
              "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600"
            ],
            variants: [
              {
                color: "Sky Blue",
                size: "L",
                stock: 25,
                price: 450,
                costPrice: 280,
                sku: "LNN-BLU-L-01",
                measurements: {
                  chest: 108,
                  length: 74,
                  shoulder: 46,
                  sleeve: 64
                }
              },
              {
                color: "White",
                size: "L",
                stock: 20,
                price: 450,
                costPrice: 280,
                sku: "LNN-WHT-L-01",
                measurements: {
                  chest: 108,
                  length: 74,
                  shoulder: 46,
                  sleeve: 64
                }
              }
            ]
          },
          tests: `
if (pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.product) {
        pm.environment.set("productId", res.data.product.id);
        pm.collectionVariables.set("productId", res.data.product.id);
        if (res.data.product.variants && res.data.product.variants.length > 0) {
            pm.environment.set("variantId", res.data.product.variants[0].id);
            pm.collectionVariables.set("variantId", res.data.product.variants[0].id);
        }
    }
}
          `
        }),
        reqItem({
          name: "List My Products (Merchant)",
          method: "GET",
          pathSegments: ["shop", "products"],
          query: [
            { key: "status", value: "published", disabled: true },
            { key: "category", value: "shirts", disabled: true },
            { key: "lowStock", value: "true", disabled: true },
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.products && res.data.products.length > 0) {
        pm.environment.set("productId", res.data.products[0].id);
        pm.collectionVariables.set("productId", res.data.products[0].id);
        if (res.data.products[0].variants && res.data.products[0].variants.length > 0) {
            pm.environment.set("variantId", res.data.products[0].variants[0].id);
            pm.collectionVariables.set("variantId", res.data.products[0].variants[0].id);
        }
    }
}
          `
        }),
        reqItem({
          name: "List My Low-Stock Products (Merchant)",
          method: "GET",
          pathSegments: ["shop", "products"],
          query: [
            { key: "lowStock", value: "true" },
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        }),
        reqItem({
          name: "Get My Product Detail (Merchant)",
          method: "GET",
          pathSegments: ["shop", "products", "{{productId}}"]
        }),
        reqItem({
          name: "Update Product Status (Publish)",
          method: "PATCH",
          pathSegments: ["shop", "products", "{{productId}}", "status"],
          body: {
            status: "published"
          }
        }),
        reqItem({
          name: "Update Product Info",
          method: "PATCH",
          pathSegments: ["shop", "products", "{{productId}}"],
          body: {
            fitNote: "regular"
          }
        }),
        reqItem({
          name: "Browse Public Products",
          method: "GET",
          pathSegments: ["products"],
          query: [
            { key: "category", value: "shirts", disabled: true },
            { key: "onSale", value: "true", disabled: true },
            { key: "q", value: "", disabled: true },
            { key: "page", value: "1" },
            { key: "limit", value: "20" },
            { key: "sort", value: "newest" }
          ],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.products && res.data.products.length > 0) {
        pm.environment.set("productId", res.data.products[0].id);
        pm.collectionVariables.set("productId", res.data.products[0].id);
    }
}
          `
        }),
        reqItem({
          name: "Get Public Product Detail",
          method: "GET",
          pathSegments: ["products", "{{productId}}"]
        }),
        reqItem({
          name: "Get Public Product Reviews",
          method: "GET",
          pathSegments: ["products", "{{productId}}", "reviews"]
        })
      ]
    },

    // 4b. Categories & Metadata Folder
    {
      name: "4b. Categories & Metadata",
      item: [
        reqItem({
          name: "List Categories (/categories)",
          method: "GET",
          pathSegments: ["categories"],
          query: [
            { key: "audience", value: "women", disabled: true }
          ]
        }),
        reqItem({
          name: "Get Measurement Schemas (/meta/measurements)",
          method: "GET",
          pathSegments: ["meta", "measurements"]
        })
      ]
    },

    // 4c. Favorites & Customer Account Folder
    {
      name: "4c. Favorites & Account",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "List Favorites (/favorites)",
          method: "GET",
          pathSegments: ["favorites"],
          query: [
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        }),
        reqItem({
          name: "Add Favorite Product (/favorites/:productId)",
          method: "POST",
          pathSegments: ["favorites", "{{productId}}"]
        }),
        reqItem({
          name: "Remove Favorite Product (/favorites/:productId)",
          method: "DELETE",
          pathSegments: ["favorites", "{{productId}}"]
        }),
        reqItem({
          name: "List Followed Shops (/me/following)",
          method: "GET",
          pathSegments: ["me", "following"],
          query: [
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        }),
        reqItem({
          name: "List My Addresses (/me/addresses)",
          method: "GET",
          pathSegments: ["me", "addresses"]
        }),
        reqItem({
          name: "Create Address (/me/addresses)",
          method: "POST",
          pathSegments: ["me", "addresses"],
          body: {
            label: "Home",
            city: "Cairo",
            area: "Maadi",
            street: "Road 9, Building 12",
            notes: "Floor 3",
            phone: "01099887766",
            isDefault: true
          },
          tests: `
if (pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.address && res.data.address.id) {
        pm.environment.set("addressId", res.data.address.id);
        pm.collectionVariables.set("addressId", res.data.address.id);
    }
}
          `
        }),
        reqItem({
          name: "Update Address (/me/addresses/:addressId)",
          method: "PATCH",
          pathSegments: ["me", "addresses", "{{addressId}}"],
          body: {
            label: "Work",
            isDefault: true
          }
        }),
        reqItem({
          name: "Delete Address (/me/addresses/:addressId)",
          method: "DELETE",
          pathSegments: ["me", "addresses", "{{addressId}}"]
        })
      ]
    },

    // 5. Offers & Coupons Folder
    {
      name: "5. Offers",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Create Shop Offer (Merchant)",
          method: "POST",
          pathSegments: ["shop", "offers"],
          body: {
            name: "Spring Season Special",
            type: "percent",
            value: 15,
            scope: "all",
            startsAt: "2026-03-01T00:00:00.000Z",
            endsAt: "2026-12-31T23:59:59.000Z",
            isActive: true
          },
          tests: `
if (pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.offer) {
        pm.environment.set("offerId", res.data.offer._id || res.data.offer.id);
        pm.collectionVariables.set("offerId", res.data.offer._id || res.data.offer.id);
    }
}
          `
        }),
        reqItem({
          name: "List Shop Offers (Merchant)",
          method: "GET",
          pathSegments: ["shop", "offers"]
        }),
        reqItem({
          name: "Get Shop Offer Detail",
          method: "GET",
          pathSegments: ["shop", "offers", "{{offerId}}"]
        }),
        reqItem({
          name: "Update Shop Offer",
          method: "PATCH",
          pathSegments: ["shop", "offers", "{{offerId}}"],
          body: {
            name: "Updated Season Promo"
          }
        }),
        reqItem({
          name: "Deactivate Shop Offer",
          method: "PATCH",
          pathSegments: ["shop", "offers", "{{offerId}}", "deactivate"]
        }),
        reqItem({
          name: "Create Shop Coupon (Merchant)",
          method: "POST",
          pathSegments: ["shop", "coupons"],
          body: {
            code: "SALE20",
            type: "percent",
            value: 20,
            minOrder: 150,
            usageLimit: 50,
            startsAt: "2026-01-01T00:00:00.000Z",
            expiresAt: "2026-12-31T23:59:59.000Z",
            isActive: true
          },
          tests: `
if (pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.coupon) {
        pm.environment.set("couponId", res.data.coupon._id || res.data.coupon.id);
        pm.collectionVariables.set("couponId", res.data.coupon._id || res.data.coupon.id);
    }
}
          `
        }),
        reqItem({
          name: "List Shop Coupons (Merchant)",
          method: "GET",
          pathSegments: ["shop", "coupons"]
        }),
        reqItem({
          name: "Get Shop Coupon Detail",
          method: "GET",
          pathSegments: ["shop", "coupons", "{{couponId}}"]
        }),
        reqItem({
          name: "Update Shop Coupon",
          method: "PATCH",
          pathSegments: ["shop", "coupons", "{{couponId}}"],
          body: {
            usageLimit: 100
          }
        }),
        reqItem({
          name: "Deactivate Shop Coupon",
          method: "PATCH",
          pathSegments: ["shop", "coupons", "{{couponId}}", "deactivate"]
        })
      ]
    },

    // 6. Cart Folder
    {
      name: "6. Cart",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Add Item to Cart",
          method: "POST",
          pathSegments: ["cart", "items"],
          body: {
            productId: "{{productId}}",
            variantId: "{{variantId}}",
            qty: 2
          },
          tests: `
if (pm.response.code === 200 || pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.cart && res.data.cart.items && res.data.cart.items.length > 0) {
        pm.environment.set("cartItemId", res.data.cart.items[0]._id || res.data.cart.items[0].id);
        pm.collectionVariables.set("cartItemId", res.data.cart.items[0]._id || res.data.cart.items[0].id);
    }
}
          `
        }),
        reqItem({
          name: "Get Cart (Grouped by Shop)",
          method: "GET",
          pathSegments: ["cart"],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.groups && res.data.groups.length > 0) {
        var firstGroup = res.data.groups[0];
        if (firstGroup.items && firstGroup.items.length > 0) {
            pm.environment.set("cartItemId", firstGroup.items[0].itemId);
            pm.collectionVariables.set("cartItemId", firstGroup.items[0].itemId);
        }
    }
}
          `
        }),
        reqItem({
          name: "Update Cart Item Quantity",
          method: "PATCH",
          pathSegments: ["cart", "items", "{{cartItemId}}"],
          body: {
            qty: 3
          }
        }),
        reqItem({
          name: "Validate Coupon on Cart",
          method: "POST",
          pathSegments: ["cart", "coupons", "validate"],
          body: {
            shopId: "{{shopId}}",
            code: "WELCOME10"
          }
        }),
        reqItem({
          name: "Remove Item from Cart",
          method: "DELETE",
          pathSegments: ["cart", "items", "{{cartItemId}}"]
        }),
        reqItem({
          name: "Clear Cart",
          method: "DELETE",
          pathSegments: ["cart"]
        })
      ]
    },

    // 7. Orders Folder
    {
      name: "7. Orders",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Checkout Order (Customer)",
          method: "POST",
          pathSegments: ["orders", "checkout"],
          headers: [
            { key: "Idempotency-Key", value: "wf-order-test-key-001" }
          ],
          body: {
            paymentMethod: "cod",
            contact: {
              name: "Sara Ibrahim",
              phone: "01044444444"
            },
            deliveryAddress: {
              city: "Cairo",
              area: "Zamalek",
              street: "26th of July St",
              notes: "Apartment 4B"
            },
            shops: [
              {
                shopId: "{{shopId}}",
                fulfillment: "delivery"
              }
            ]
          },
          tests: `
if (pm.response.code === 200 || pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.order) {
        pm.environment.set("orderId", res.data.order.id);
        pm.collectionVariables.set("orderId", res.data.order.id);
        if (res.data.order.subOrders && res.data.order.subOrders.length > 0) {
            pm.environment.set("subOrderId", res.data.order.subOrders[0].id);
            pm.collectionVariables.set("subOrderId", res.data.order.subOrders[0].id);
        }
    }
}
          `
        }),
        reqItem({
          name: "List My Orders (Customer)",
          method: "GET",
          pathSegments: ["orders"],
          query: [
            { key: "group", value: "active", disabled: true },
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.orders && res.data.orders.length > 0) {
        pm.environment.set("orderId", res.data.orders[0].id);
        pm.collectionVariables.set("orderId", res.data.orders[0].id);
        if (res.data.orders[0].subOrders && res.data.orders[0].subOrders.length > 0) {
            pm.environment.set("subOrderId", res.data.orders[0].subOrders[0].id);
            pm.collectionVariables.set("subOrderId", res.data.orders[0].subOrders[0].id);
        }
    }
}
          `
        }),
        reqItem({
          name: "Get My Order Details",
          method: "GET",
          pathSegments: ["orders", "{{orderId}}"]
        }),
        reqItem({
          name: "Cancel My Sub-Order",
          method: "PATCH",
          pathSegments: ["orders", "{{orderId}}", "sub-orders", "{{subOrderId}}", "cancel"]
        }),
        reqItem({
          name: "Confirm Mock Payment (Dev only)",
          method: "POST",
          pathSegments: ["payments", "mock", "confirm"],
          body: {
            orderId: "{{orderId}}",
            success: true
          }
        }),
        reqItem({
          name: "Paymob Webhook Simulator",
          method: "POST",
          pathSegments: ["payments", "paymob", "webhook"],
          body: {
            type: "TRANSACTION",
            obj: {
              id: 99887766,
              success: true,
              order: { id: 123456 },
              special_reference: "{{orderId}}"
            }
          }
        })
      ]
    },

    // 8. Merchant Orders & Stats Folder
    {
      name: "8. Merchant Orders & Stats",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Get Merchant Dashboard Stats (/shop/stats)",
          method: "GET",
          pathSegments: ["shop", "stats"],
          query: [
            { key: "range", value: "7d" }
          ]
        }),
        reqItem({
          name: "List Merchant Sub-Orders",
          method: "GET",
          pathSegments: ["shop", "orders"],
          query: [
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.items && res.data.items.length > 0) {
        pm.environment.set("subOrderId", res.data.items[0].id);
        pm.collectionVariables.set("subOrderId", res.data.items[0].id);
    }
}
          `
        }),
        reqItem({
          name: "Get Merchant Sub-Order Detail",
          method: "GET",
          pathSegments: ["shop", "orders", "{{subOrderId}}"]
        }),
        reqItem({
          name: "Update Sub-Order Status (ready / out_for_delivery / completed)",
          method: "PATCH",
          pathSegments: ["shop", "orders", "{{subOrderId}}", "status"],
          body: {
            status: "ready"
          }
        })
      ]
    },

    // 9. Ledger Folder
    {
      name: "9. Ledger",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Get Merchant Balance & Debt",
          method: "GET",
          pathSegments: ["shops", "me", "balance"]
        }),
        reqItem({
          name: "Get Merchant Ledger Entries",
          method: "GET",
          pathSegments: ["shops", "me", "ledger"]
        }),
        reqItem({
          name: "Get Admin Full Platform Ledger",
          method: "GET",
          auth: adminAuthFolder,
          pathSegments: ["admin", "ledger"],
          query: [
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        })
      ]
    },

    // 10. Chat Folder
    {
      name: "10. Chat",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Start Conversation",
          method: "POST",
          pathSegments: ["conversations"],
          body: {
            shopId: "{{shopId}}",
            productId: "{{productId}}"
          },
          tests: `
if (pm.response.code === 200 || pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.conversation) {
        pm.environment.set("conversationId", res.data.conversation.id);
        pm.collectionVariables.set("conversationId", res.data.conversation.id);
    }
}
          `
        }),
        reqItem({
          name: "List Conversations",
          method: "GET",
          pathSegments: ["conversations"],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.items && res.data.items.length > 0) {
        pm.environment.set("conversationId", res.data.items[0].id);
        pm.collectionVariables.set("conversationId", res.data.items[0].id);
    }
}
          `
        }),
        reqItem({
          name: "Get Conversation Messages",
          method: "GET",
          pathSegments: ["conversations", "{{conversationId}}", "messages"],
          query: [
            { key: "limit", value: "30" }
          ]
        }),
        reqItem({
          name: "Send Message in Conversation",
          method: "POST",
          pathSegments: ["conversations", "{{conversationId}}", "messages"],
          body: {
            text: "Hello! Is this product available in size XL in stock?"
          }
        }),
        reqItem({
          name: "Mark Conversation Read",
          method: "PATCH",
          pathSegments: ["conversations", "{{conversationId}}", "read"]
        })
      ]
    },

    // 11. Reports Folder
    {
      name: "11. Reports",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Submit Report",
          method: "POST",
          pathSegments: ["reports"],
          body: {
            targetType: "shop",
            targetId: "{{shopId}}",
            reasonCode: "SUSPICIOUS_ACTIVITY",
            details: "Shop is asking for direct bank transfer instead of platform checkout"
          },
          tests: `
if (pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.report) {
        pm.environment.set("reportId", res.data.report.id);
        pm.collectionVariables.set("reportId", res.data.report.id);
    }
}
          `
        })
      ]
    },

    // 12. Returns Folder
    {
      name: "12. Returns",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Request Return (Customer)",
          method: "POST",
          pathSegments: ["returns"],
          body: {
            subOrderId: "{{subOrderId}}",
            items: [
              {
                itemIndex: 0,
                qty: 1,
                reasonCode: "WRONG_SIZE"
              }
            ],
            reasonCode: "WRONG_SIZE",
            details: "Size is slightly larger than anticipated"
          },
          tests: `
if (pm.response.code === 201) {
    var res = pm.response.json();
    if (res.data && res.data.returnRequest) {
        pm.environment.set("returnRequestId", res.data.returnRequest.id);
        pm.collectionVariables.set("returnRequestId", res.data.returnRequest.id);
    }
}
          `
        }),
        reqItem({
          name: "List My Returns (Customer)",
          method: "GET",
          pathSegments: ["returns"]
        }),
        reqItem({
          name: "Get Return Request Detail (Customer)",
          method: "GET",
          pathSegments: ["returns", "{{returnRequestId}}"]
        }),
        reqItem({
          name: "List Shop Returns (Merchant)",
          method: "GET",
          pathSegments: ["shop", "returns"],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.items && res.data.items.length > 0) {
        pm.environment.set("returnRequestId", res.data.items[0].id);
        pm.collectionVariables.set("returnRequestId", res.data.items[0].id);
    }
}
          `
        }),
        reqItem({
          name: "Merchant Decide on Return Request",
          method: "PATCH",
          pathSegments: ["shop", "returns", "{{returnRequestId}}", "decision"],
          body: {
            decision: "approve"
          }
        }),
        reqItem({
          name: "Merchant Confirm Received & Restock",
          method: "PATCH",
          pathSegments: ["shop", "returns", "{{returnRequestId}}", "received"],
          body: {
            restock: true
          }
        })
      ]
    },

    // 13. Reviews Folder
    {
      name: "13. Reviews",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "Create Product Review (Customer)",
          method: "POST",
          pathSegments: ["reviews"],
          body: {
            subOrderId: "{{subOrderId}}",
            productId: "{{productId}}",
            rating: 5,
            comment: "Excellent quality and fast delivery! Very pleased with the material."
          }
        })
      ]
    },

    // 14. Notifications & Devices Folder
    {
      name: "14. Notifications",
      auth: bearerAuthFolder,
      item: [
        reqItem({
          name: "List Notifications",
          method: "GET",
          pathSegments: ["notifications"],
          query: [
            { key: "unread", value: "true" }
          ],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.items && res.data.items.length > 0) {
        pm.environment.set("notificationId", res.data.items[0].id);
        pm.collectionVariables.set("notificationId", res.data.items[0].id);
    }
}
          `
        }),
        reqItem({
          name: "Mark Notification as Read",
          method: "PATCH",
          pathSegments: ["notifications", "{{notificationId}}", "read"]
        }),
        reqItem({
          name: "Mark All Notifications as Read",
          method: "PATCH",
          pathSegments: ["notifications", "read-all"]
        }),
        reqItem({
          name: "Register Device Token (Push Notifications)",
          method: "POST",
          pathSegments: ["devices"],
          body: {
            token: "{{deviceToken}}",
            platform: "android"
          }
        }),
        reqItem({
          name: "Unregister Device Token",
          method: "DELETE",
          pathSegments: ["devices", "{{deviceToken}}"]
        })
      ]
    },

    // 15. Admin Folder
    {
      name: "15. Admin",
      auth: adminAuthFolder,
      item: [
        reqItem({
          name: "Admin Ping (Health Check)",
          method: "GET",
          pathSegments: ["admin", "ping"]
        }),
        reqItem({
          name: "List All Shops (Admin)",
          method: "GET",
          pathSegments: ["admin", "shops"],
          query: [
            { key: "status", value: "pending", disabled: true },
            { key: "q", value: "", disabled: true },
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        }),
        reqItem({
          name: "Get Shop Detail (Admin)",
          method: "GET",
          pathSegments: ["admin", "shops", "{{shopId}}"]
        }),
        reqItem({
          name: "Update Shop Status (Approve / Reject)",
          method: "PATCH",
          pathSegments: ["admin", "shops", "{{shopId}}", "status"],
          body: {
            status: "approved"
          }
        }),
        reqItem({
          name: "Get Shop Verification Documents (Admin)",
          method: "GET",
          pathSegments: ["admin", "shops", "{{shopId}}", "verification-documents"],
          tests: `
if (pm.response.code === 200) {
    var res = pm.response.json();
    if (res.data && res.data.documents && res.data.documents.length > 0) {
        pm.environment.set("docId", res.data.documents[0].id);
        pm.collectionVariables.set("docId", res.data.documents[0].id);
    }
}
          `
        }),
        reqItem({
          name: "View Decrypted Verification Document File (Admin)",
          method: "GET",
          pathSegments: ["admin", "verification-documents", "{{docId}}", "file"]
        }),
        reqItem({
          name: "Get Verification Document Access Logs",
          method: "GET",
          pathSegments: ["admin", "document-access-logs"]
        }),
        reqItem({
          name: "Update Shop Commission Settings",
          method: "PATCH",
          pathSegments: ["admin", "shops", "{{shopId}}", "commission"],
          body: {
            rate: 0.12,
            exempt: false
          }
        }),
        reqItem({
          name: "Update Shop Credit Limit",
          method: "PATCH",
          pathSegments: ["admin", "shops", "{{shopId}}", "credit-limit"],
          body: {
            creditLimit: 3000
          }
        }),
        reqItem({
          name: "List Shops Ranked by Debt",
          method: "GET",
          pathSegments: ["admin", "shops", "debts"]
        }),
        reqItem({
          name: "Record Debt Payment (Shop Paid Mall)",
          method: "POST",
          pathSegments: ["admin", "shops", "{{shopId}}", "ledger", "payments"],
          body: {
            amount: 500,
            note: "Cash payment settled at central office"
          }
        }),
        reqItem({
          name: "Record Merchant Payout (Mall Paid Shop)",
          method: "POST",
          pathSegments: ["admin", "shops", "{{shopId}}", "payouts"],
          body: {
            amount: 1000,
            note: "Bi-weekly online sales payout transfer"
          }
        }),
        reqItem({
          name: "List All Users (Admin)",
          method: "GET",
          pathSegments: ["admin", "users"],
          query: [
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        }),
        reqItem({
          name: "Create Support User (Admin)",
          method: "POST",
          pathSegments: ["admin", "users"],
          body: {
            name: "Support Agent Salma",
            email: "salma.support@worldfashion.local",
            phone: "01099112233",
            password: "SupportPass123!",
            role: "support"
          }
        }),
        reqItem({
          name: "Get User Detail (Admin)",
          method: "GET",
          pathSegments: ["admin", "users", "{{userId}}"]
        }),
        reqItem({
          name: "Toggle User Active State (Admin)",
          method: "PATCH",
          pathSegments: ["admin", "users", "{{userId}}", "active"],
          body: {
            isActive: true
          }
        }),
        reqItem({
          name: "List All Sub-Orders (Admin)",
          method: "GET",
          pathSegments: ["admin", "orders"],
          query: [
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        }),
        reqItem({
          name: "Get Sub-Order Detail (Admin)",
          method: "GET",
          pathSegments: ["admin", "orders", "sub-orders", "{{subOrderId}}"]
        }),
        reqItem({
          name: "Admin Override Sub-Order Status",
          method: "PATCH",
          pathSegments: ["admin", "orders", "sub-orders", "{{subOrderId}}", "status"],
          body: {
            status: "cancelled",
            reason: "Admin intervened due to shop dispatch failure"
          }
        }),
        reqItem({
          name: "List Moderation Reports (Admin)",
          method: "GET",
          pathSegments: ["admin", "reports"],
          query: [
            { key: "status", value: "open" }
          ]
        }),
        reqItem({
          name: "Get Reported Conversation Detail (Admin)",
          method: "GET",
          pathSegments: ["admin", "reports", "{{reportId}}", "conversation"]
        }),
        reqItem({
          name: "Resolve Moderation Report",
          method: "PATCH",
          pathSegments: ["admin", "reports", "{{reportId}}", "resolve"],
          body: {
            action: "warning",
            notes: "Merchant warned against off-platform communication"
          }
        }),
        reqItem({
          name: "List Shop Violations (Admin)",
          method: "GET",
          pathSegments: ["admin", "shops", "{{shopId}}", "violations"]
        }),
        reqItem({
          name: "Create Manual Shop Violation (Admin)",
          method: "POST",
          pathSegments: ["admin", "shops", "{{shopId}}", "violations"],
          body: {
            type: "ADMIN_MANUAL",
            note: "Late preparation beyond 48 hours repeated",
            points: 1
          }
        }),
        reqItem({
          name: "List Audit Logs (Admin)",
          method: "GET",
          pathSegments: ["admin", "audit-logs"],
          query: [
            { key: "targetType", value: "Shop", disabled: true },
            { key: "targetId", value: "{{shopId}}", disabled: true },
            { key: "action", value: "SHOP_RESUBMITTED", disabled: true },
            { key: "page", value: "1" },
            { key: "limit", value: "20" }
          ]
        }),
        reqItem({
          name: "Get Platform Analytics & Financial Stats (Admin)",
          method: "GET",
          pathSegments: ["admin", "stats"],
          query: [
            { key: "days", value: "7" }
          ]
        })
      ]
    }
  ]
};

// Write files to root docs/ and Backend/docs/
const collectionStr = JSON.stringify(collection, null, 2);
const environmentStr = JSON.stringify(environment, null, 2);

fs.writeFileSync(path.join(rootDocsDir, "WorldFashion.postman_collection.json"), collectionStr, "utf8");
fs.writeFileSync(path.join(rootDocsDir, "WorldFashion.postman_environment.json"), environmentStr, "utf8");

fs.writeFileSync(path.join(backendDocsDir, "WorldFashion.postman_collection.json"), collectionStr, "utf8");
fs.writeFileSync(path.join(backendDocsDir, "WorldFashion.postman_environment.json"), environmentStr, "utf8");

console.log("Postman collection and environment successfully generated in docs/ and Backend/docs/!");

