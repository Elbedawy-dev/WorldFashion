const { SHOP_TIMEZONE } = require("../config/platform");

function getDatePartsInTz(date, timeZone = SHOP_TIMEZONE) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = formatter.formatToParts(date);
  const map = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

function formatYmd(year, month, day) {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getTimeZoneOffsetMs(utcMs, timeZone = SHOP_TIMEZONE) {
  const p = getDatePartsInTz(new Date(utcMs), timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - utcMs;
}

function startOfDayUtc(year, month, day, timeZone = SHOP_TIMEZONE) {
  const nominalUtc = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
  const offset1 = getTimeZoneOffsetMs(nominalUtc, timeZone);
  let candidate = nominalUtc - offset1;
  const offset2 = getTimeZoneOffsetMs(candidate, timeZone);
  if (offset2 !== offset1) {
    candidate = nominalUtc - offset2;
  }
  return new Date(candidate);
}

/**
 * Builds an inclusive chronological day range ending on "today" in SHOP_TIMEZONE.
 * @param {number} daysCount - Number of calendar days (1 for today, 7 for 7d, 30 for 30d)
 * @param {Date} [now=new Date()]
 * @returns {{ startDate: Date, endDate: Date, dates: string[], timeZone: string }}
 */
function buildDayRange(daysCount, now = new Date(), timeZone = SHOP_TIMEZONE) {
  const count = Math.max(1, Number(daysCount) || 1);
  const today = getDatePartsInTz(now, timeZone);
  const baseUtcDay = Date.UTC(today.year, today.month - 1, today.day);

  const dates = [];
  let startDate = null;

  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(baseUtcDay - i * 24 * 60 * 60 * 1000);
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    dates.push(formatYmd(y, m, day));
    if (i === count - 1) {
      startDate = startOfDayUtc(y, m, day, timeZone);
    }
  }

  return {
    startDate,
    endDate: now,
    dates,
    timeZone,
  };
}

module.exports = {
  buildDayRange,
  getDatePartsInTz,
  startOfDayUtc,
};
