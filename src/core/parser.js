import {
  compareDateTimeParts,
  isValidGregorianDate,
  isValidJalaliDate,
  toGregorian,
  toJalali
} from './jalali.js';

export function normalizeDigits(input) {
  const text = input == null ? '' : String(input);
  return text.replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);
    if (code >= 0x06f0 && code <= 0x06f9) {
      return String(code - 0x06f0);
    }
    return String(code - 0x0660);
  });
}

export function toPersianDigits(input) {
  const text = input == null ? '' : String(input);
  return text.replace(/[0-9]/g, (digit) => String.fromCharCode(0x06f0 + Number(digit)));
}

export function pad2(num) {
  return String(num).padStart(2, '0');
}

export function pad4(num) {
  return String(num).padStart(4, '0');
}

export function formatDateParts(parts, format, options = {}) {
  if (parts == null || format == null) {
    return '';
  }
  const year = parts.year ?? 0;
  const month = parts.month ?? 0;
  const day = parts.day ?? 0;
  const hour = parts.hour ?? 0;
  const minute = parts.minute ?? 0;
  const formatted = String(format).replace(/YYYY|MM|DD|HH|mm/g, (token) => {
    if (token === 'YYYY') {
      return pad4(year);
    }
    if (token === 'MM') {
      return pad2(month);
    }
    if (token === 'DD') {
      return pad2(day);
    }
    if (token === 'HH') {
      return pad2(hour);
    }
    return pad2(minute);
  });
  return options.persianNumerals ? toPersianDigits(formatted) : formatted;
}

export function buildDatePayload(gregorianParts, options = {}) {
  if (gregorianParts == null) {
    return null;
  }

  const enableTime = Boolean(options.enableTime);
  const displayCalendar = options.calendar === 'gregorian' ? 'gregorian' : 'jalali';
  const outputCalendar = options.outputCalendar === 'jalali' ? 'jalali' : 'gregorian';
  const hour = gregorianParts.hour ?? 0;
  const minute = gregorianParts.minute ?? 0;
  const gregorian = {
    year: gregorianParts.year,
    month: gregorianParts.month,
    day: gregorianParts.day,
    hour,
    minute
  };
  const jalaliParts = toJalali(gregorian.year, gregorian.month, gregorian.day);
  const jalali = {
    year: jalaliParts.year,
    month: jalaliParts.month,
    day: jalaliParts.day,
    hour,
    minute
  };
  const timeSuffix = enableTime ? ' HH:mm' : '';
  const gregorianFormat = `YYYY-MM-DD${timeSuffix}`;
  const jalaliFormat = `YYYY/MM/DD${timeSuffix}`;
  const displayFormat = options.displayFormat || (displayCalendar === 'jalali' ? `YYYY/MM/DD${timeSuffix}` : `YYYY-MM-DD${timeSuffix}`);
  const outputFormat = options.outputFormat || (outputCalendar === 'jalali' ? `YYYY/MM/DD${timeSuffix}` : `YYYY-MM-DD${timeSuffix}`);
  const displayParts = displayCalendar === 'jalali' ? jalali : gregorian;
  const outputParts = outputCalendar === 'jalali' ? jalali : gregorian;
  const persianNumerals = typeof options.persianNumerals === 'boolean'
    ? options.persianNumerals
    : displayCalendar === 'jalali';

  return {
    gregorian: {
      ...gregorian,
      formatted: formatDateParts(gregorian, gregorianFormat)
    },
    jalali: {
      ...jalali,
      formatted: formatDateParts(jalali, jalaliFormat)
    },
    display: formatDateParts(displayParts, displayFormat, { persianNumerals }),
    output: formatDateParts(outputParts, outputFormat, { persianNumerals: false }),
    date: new Date(gregorian.year, gregorian.month - 1, gregorian.day, hour, minute, 0, 0)
  };
}

function toInteger(value) {
  if (value == null || value === '') {
    return null;
  }
  const number = Number(value);
  return Number.isInteger(number) ? number : null;
}

function parseParts(year, month, day, hour, minute, calendar) {
  const validTime = hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
  if (!validTime) {
    return null;
  }
  if (calendar === 'jalali') {
    if (!isValidJalaliDate(year, month, day)) {
      return null;
    }
    return { ...toGregorian(year, month, day), hour, minute };
  }
  if (!isValidGregorianDate(year, month, day)) {
    return null;
  }
  return { year, month, day, hour, minute };
}

export function parseInputToGregorian(value, calendar = 'gregorian', normalizeInput = true) {
  if (value == null) {
    return null;
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return null;
    }
    return parseParts(
      value.getFullYear(),
      value.getMonth() + 1,
      value.getDate(),
      value.getHours(),
      value.getMinutes(),
      'gregorian'
    );
  }

  if (typeof value === 'object' && !Array.isArray(value)) {
    const year = toInteger(value.year);
    const month = toInteger(value.month);
    const day = toInteger(value.day);
    const hour = value.hour == null ? 0 : toInteger(value.hour);
    const minute = value.minute == null ? 0 : toInteger(value.minute);
    if (year == null || month == null || day == null || hour == null || minute == null) {
      return null;
    }
    return parseParts(year, month, day, hour, minute, calendar);
  }

  if (typeof value === 'string') {
    const text = (normalizeInput ? normalizeDigits(value) : value).trim();
    if (!text) {
      return null;
    }
    const match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[\sT]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/);
    if (!match) {
      return null;
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = match[4] == null ? 0 : Number(match[4]);
    const minute = match[5] == null ? 0 : Number(match[5]);
    const second = match[6] == null ? 0 : Number(match[6]);
    if (second < 0 || second > 59) {
      return null;
    }
    return parseParts(year, month, day, hour, minute, calendar);
  }

  return null;
}

export function parseRangeInputToGregorian(value, calendar = 'gregorian', rangeSeparator = ' - ', normalizeInput = true) {
  let startValue = null;
  let endValue = null;

  if (value == null) {
    return { start: null, end: null };
  }

  if (Array.isArray(value)) {
    startValue = value[0] ?? null;
    endValue = value[1] ?? null;
  } else if (typeof value === 'object' && !(value instanceof Date)) {
    startValue = value.start ?? null;
    endValue = value.end ?? null;
  } else if (typeof value === 'string') {
    const text = (normalizeInput ? normalizeDigits(value) : value).trim();
    if (!text) {
      return { start: null, end: null };
    }
    const separator = rangeSeparator || ' - ';
    const pieces = text.split(separator);
    startValue = pieces[0]?.trim() ?? null;
    endValue = pieces.length > 1 ? pieces[1].trim() : null;
  } else {
    startValue = value;
  }

  let start = parseInputToGregorian(startValue, calendar, normalizeInput);
  let end = parseInputToGregorian(endValue, calendar, normalizeInput);

  if (start && end && compareDateTimeParts(start, end) > 0) {
    const swapped = start;
    start = end;
    end = swapped;
  }

  return { start, end };
}
