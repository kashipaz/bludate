const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

export function div(a, b) {
  return ~~(a / b);
}

export function mod(a, b) {
  return a - ~~(a / b) * b;
}

export function jalCal(jy) {
  if (!Number.isInteger(jy) || jy < BREAKS[0] || jy >= BREAKS[BREAKS.length - 1]) {
    throw new RangeError(`Invalid Jalali year ${jy}`);
  }

  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jump = 0;

  for (let i = 1; i < BREAKS.length; i += 1) {
    const jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) {
      break;
    }
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }

  let n = jy - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);

  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }

  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) {
    leap = 4;
  }

  return { leap, gy, march };
}

export function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
    + div(153 * mod(gm + 9, 12) + 2, 5)
    + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

export function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j += div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { year: gy, month: gm, day: gd };
}

export function j2d(jy, jm, jd) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

export function d2j(jdn) {
  const gy = d2g(jdn).year;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;

  if (k >= 0) {
    if (k <= 185) {
      return {
        year: jy,
        month: 1 + div(k, 31),
        day: mod(k, 31) + 1
      };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) {
      k += 1;
    }
  }

  return {
    year: jy,
    month: 7 + div(k, 30),
    day: mod(k, 30) + 1
  };
}

export function toJalali(gy, gm, gd) {
  return d2j(g2d(gy, gm, gd));
}

export function toGregorian(jy, jm, jd) {
  return d2g(j2d(jy, jm, jd));
}

export function isLeapJalaliYear(jy) {
  return jalCal(jy).leap === 0;
}

export function isLeapGregorianYear(gy) {
  return (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
}

export function jalaliMonthLength(jy, jm) {
  if (!Number.isInteger(jm) || jm < 1 || jm > 12) {
    return 0;
  }
  if (jm <= 6) {
    return 31;
  }
  if (jm <= 11) {
    return 30;
  }
  return isLeapJalaliYear(jy) ? 30 : 29;
}

export function gregorianMonthLength(gy, gm) {
  if (!Number.isInteger(gm) || gm < 1 || gm > 12) {
    return 0;
  }
  if (gm === 2) {
    return isLeapGregorianYear(gy) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(gm) ? 30 : 31;
}

export function isValidJalaliDate(jy, jm, jd) {
  if (!Number.isInteger(jy) || jy < BREAKS[0] || jy >= BREAKS[BREAKS.length - 1]) {
    return false;
  }
  if (!Number.isInteger(jm) || jm < 1 || jm > 12) {
    return false;
  }
  if (!Number.isInteger(jd) || jd < 1) {
    return false;
  }
  return jd <= jalaliMonthLength(jy, jm);
}

export function isValidGregorianDate(gy, gm, gd) {
  if (!Number.isInteger(gy) || gy < 1 || gy > 9999) {
    return false;
  }
  if (!Number.isInteger(gm) || gm < 1 || gm > 12) {
    return false;
  }
  if (!Number.isInteger(gd) || gd < 1) {
    return false;
  }
  return gd <= gregorianMonthLength(gy, gm);
}

export function getDayOfWeek(gy, gm, gd) {
  return new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay();
}

export function getTodayGregorian() {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hour: now.getHours(),
    minute: now.getMinutes()
  };
}

export function compareDateParts(a, b) {
  if (a == null && b == null) {
    return 0;
  }
  if (a == null) {
    return -1;
  }
  if (b == null) {
    return 1;
  }
  if (a.year !== b.year) {
    return a.year < b.year ? -1 : 1;
  }
  if (a.month !== b.month) {
    return a.month < b.month ? -1 : 1;
  }
  if (a.day !== b.day) {
    return a.day < b.day ? -1 : 1;
  }
  return 0;
}

export function compareDateTimeParts(a, b) {
  const dateComparison = compareDateParts(a, b);
  if (dateComparison !== 0) {
    return dateComparison;
  }
  const aHour = a?.hour ?? 0;
  const bHour = b?.hour ?? 0;
  if (aHour !== bHour) {
    return aHour < bHour ? -1 : 1;
  }
  const aMinute = a?.minute ?? 0;
  const bMinute = b?.minute ?? 0;
  if (aMinute !== bMinute) {
    return aMinute < bMinute ? -1 : 1;
  }
  return 0;
}

export function shiftMonth(calendar, year, month, delta) {
  const total = year * 12 + (month - 1) + delta;
  const shiftedYear = Math.floor(total / 12);
  const shiftedMonth = total - shiftedYear * 12 + 1;
  return { year: shiftedYear, month: shiftedMonth };
}

export function getCalendarGrid(calendar, year, month, firstDayOfWeek) {
  const activeCalendar = calendar === 'jalali' ? 'jalali' : 'gregorian';
  const weekStart = firstDayOfWeek == null ? (activeCalendar === 'jalali' ? 6 : 0) : firstDayOfWeek;
  const firstGregorian = activeCalendar === 'jalali'
    ? toGregorian(year, month, 1)
    : { year, month, day: 1 };
  const firstWeekday = getDayOfWeek(firstGregorian.year, firstGregorian.month, firstGregorian.day);
  const offset = ((firstWeekday - weekStart) % 7 + 7) % 7;
  const firstJdn = g2d(firstGregorian.year, firstGregorian.month, firstGregorian.day);
  const today = getTodayGregorian();
  const cells = [];

  for (let index = 0; index < 42; index += 1) {
    const jdn = firstJdn - offset + index;
    const gregorian = d2g(jdn);
    const jalali = d2j(jdn);
    const active = activeCalendar === 'jalali' ? jalali : gregorian;
    cells.push({
      year: active.year,
      month: active.month,
      day: active.day,
      gregorian,
      jalali,
      isCurrentMonth: active.year === year && active.month === month,
      isToday: compareDateParts(gregorian, today) === 0
    });
  }

  return cells;
}

export const LOCALE_DATA = {
  fa: {
    months: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'],
    gregorianMonths: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
    weekdaysShort: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'],
    weekdaysMin: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'],
    today: 'امروز',
    clear: 'پاک کردن',
    time: 'ساعت',
    hour: 'ساعت',
    minute: 'دقیقه'
  },
  en: {
    months: ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'],
    gregorianMonths: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    weekdaysShort: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    weekdaysMin: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    today: 'Today',
    clear: 'Clear',
    time: 'Time',
    hour: 'Hour',
    minute: 'Minute'
  }
};
