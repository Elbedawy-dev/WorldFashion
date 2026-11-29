const asyncHandler = require("../utils/asyncHandler");
const {
  PRODUCT_TYPES,
  MEASUREMENTS_BY_TYPE,
  MEASUREMENT_UNIT,
  MEASUREMENT_LABELS,
  PRODUCT_TYPE_LABELS,
} = require("../config/measurements");

const getMeasurements = asyncHandler(async (req, res) => {
  const productTypes = PRODUCT_TYPES.map((type) => {
    const keys = MEASUREMENTS_BY_TYPE[type] || [];
    return {
      type,
      label: PRODUCT_TYPE_LABELS[type] || { ar: type, en: type },
      measurements: keys.map((key) => ({
        key,
        label: {
          ar: MEASUREMENT_LABELS[key]?.ar || key,
          en: MEASUREMENT_LABELS[key]?.en || key,
        },
        unit: MEASUREMENT_LABELS[key]?.unit || MEASUREMENT_UNIT,
      })),
    };
  });

  res.json({
    success: true,
    data: {
      unit: MEASUREMENT_UNIT,
      productTypes,
      measurementsByType: MEASUREMENTS_BY_TYPE,
      labels: MEASUREMENT_LABELS,
    },
  });
});

module.exports = {
  getMeasurements,
};
