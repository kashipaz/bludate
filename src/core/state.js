import {
  compareDateParts,
  compareDateTimeParts,
  getTodayGregorian,
  shiftMonth,
  toJalali
} from './jalali.js';
import {
  buildDatePayload,
  parseInputToGregorian,
  parseRangeInputToGregorian
} from './parser.js';

export const DEFAULT_OPTIONS = {
  calendar: 'jalali',
  outputCalendar: 'gregorian',
  mode: 'single',
  enableTime: false,
  persianNumerals: null,
  normalizeInput: true,
  showTodayButton: true,
  showClearButton: true,
  closeOnSelect: true,
  allowManualInput: true,
  rtl: 'auto',
  theme: 'light',
  locale: 'auto',
  firstDayOfWeek: null,
  displayFormat: null,
  outputFormat: null,
  rangeSeparator: ' - ',
  minDate: null,
  maxDate: null,
  disabledDates: null,
  initialDate: null,
  onChange: null,
  onOpen: null,
  onClose: null
};

function clampInteger(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return min;
  }
  return Math.max(min, Math.min(max, Math.trunc(number)));
}

export class BluDateState {
  constructor(options = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.resolvedOptions = this.getResolvedOptions();
    this.minDate = this.parseBoundary(this.options.minDate);
    this.maxDate = this.parseBoundary(this.options.maxDate);
    this.viewMode = 'days';
    this.selectedStart = null;
    this.selectedEnd = null;
    this.hoveredDate = null;
    this.isOpen = false;

    const initial = this.resolvedOptions.mode === 'range'
      ? parseRangeInputToGregorian(
        this.options.initialDate,
        this.resolvedOptions.calendar,
        this.resolvedOptions.rangeSeparator,
        this.resolvedOptions.normalizeInput
      )
      : {
        start: parseInputToGregorian(
          this.options.initialDate,
          this.resolvedOptions.calendar,
          this.resolvedOptions.normalizeInput
        ),
        end: null
      };

    this.initialDate = initial.start;
    if (initial.start && !this.isDateDisabled(initial.start)) {
      this.selectedStart = initial.start;
    }
    if (initial.end && !this.isDateDisabled(initial.end)) {
      this.selectedEnd = initial.end;
    }

    this.syncViewTo(this.selectedStart || getTodayGregorian());
  }

  getResolvedOptions() {
    const options = this.options;
    const calendar = options.calendar;
    const outputCalendar = options.outputCalendar;
    const enableTime = Boolean(options.enableTime);
    const timeSuffix = enableTime ? ' HH:mm' : '';
    const displayFormat = options.displayFormat == null
      ? `${calendar === 'jalali' ? 'YYYY/MM/DD' : 'YYYY-MM-DD'}${timeSuffix}`
      : options.displayFormat;
    const outputFormat = options.outputFormat == null
      ? `${outputCalendar === 'jalali' ? 'YYYY/MM/DD' : 'YYYY-MM-DD'}${timeSuffix}`
      : options.outputFormat;

    return {
      ...options,
      persianNumerals: typeof options.persianNumerals === 'boolean'
        ? options.persianNumerals
        : calendar === 'jalali',
      rtl: options.rtl === 'auto' ? calendar === 'jalali' : Boolean(options.rtl),
      locale: options.locale === 'auto' ? (calendar === 'jalali' ? 'fa' : 'en') : options.locale,
      firstDayOfWeek: options.firstDayOfWeek == null
        ? (calendar === 'jalali' ? 6 : 0)
        : Number(options.firstDayOfWeek),
      displayFormat,
      outputFormat
    };
  }

  parseBoundary(value) {
    if (value == null) {
      return null;
    }
    return parseInputToGregorian(
      value,
      this.resolvedOptions.calendar,
      this.resolvedOptions.normalizeInput
    );
  }

  syncViewTo(gregorianParts) {
    if (!gregorianParts) {
      return;
    }
    const display = this.resolvedOptions.calendar === 'jalali'
      ? toJalali(gregorianParts.year, gregorianParts.month, gregorianParts.day)
      : gregorianParts;
    this.viewYear = display.year;
    this.viewMonth = display.month;
  }

  updateOptions(partialOptions = {}) {
    this.options = { ...this.options, ...partialOptions };
    this.resolvedOptions = this.getResolvedOptions();
    if (this.resolvedOptions.mode === 'single') {
      this.selectedEnd = null;
      this.hoveredDate = null;
    }
    this.minDate = this.parseBoundary(this.options.minDate);
    this.maxDate = this.parseBoundary(this.options.maxDate);
    this.syncViewTo(this.selectedStart || getTodayGregorian());
    return this.resolvedOptions;
  }

  isDateDisabled(gregorianParts) {
    if (!gregorianParts) {
      return true;
    }
    if (this.minDate && compareDateParts(gregorianParts, this.minDate) < 0) {
      return true;
    }
    if (this.maxDate && compareDateParts(gregorianParts, this.maxDate) > 0) {
      return true;
    }

    const disabledDates = this.options.disabledDates;
    if (disabledDates == null) {
      return false;
    }
    if (typeof disabledDates === 'function') {
      const jalaliParts = toJalali(gregorianParts.year, gregorianParts.month, gregorianParts.day);
      return Boolean(disabledDates(
        {
          year: gregorianParts.year,
          month: gregorianParts.month,
          day: gregorianParts.day,
          hour: gregorianParts.hour ?? 0,
          minute: gregorianParts.minute ?? 0
        },
        {
          year: jalaliParts.year,
          month: jalaliParts.month,
          day: jalaliParts.day,
          hour: gregorianParts.hour ?? 0,
          minute: gregorianParts.minute ?? 0
        }
      ));
    }
    if (Array.isArray(disabledDates)) {
      return disabledDates.some((item) => {
        const parsed = parseInputToGregorian(
          item,
          this.resolvedOptions.calendar,
          this.resolvedOptions.normalizeInput
        );
        return parsed != null && compareDateParts(parsed, gregorianParts) === 0;
      });
    }
    return false;
  }

  prepareSelection(gregorianParts, target = 'start') {
    let hour = gregorianParts.hour;
    let minute = gregorianParts.minute;

    if (this.resolvedOptions.enableTime) {
      const reference = target === 'end'
        ? (this.selectedEnd || this.selectedStart)
        : this.selectedStart;
      if (reference) {
        hour = reference.hour ?? 0;
        minute = reference.minute ?? 0;
      } else {
        hour = hour ?? 0;
        minute = minute ?? 0;
      }
    } else {
      hour = 0;
      minute = 0;
    }

    return {
      year: gregorianParts.year,
      month: gregorianParts.month,
      day: gregorianParts.day,
      hour,
      minute
    };
  }

  selectDate(gregorianParts) {
    if (!gregorianParts || this.isDateDisabled(gregorianParts)) {
      return false;
    }

    if (this.resolvedOptions.mode === 'range') {
      if (!this.selectedStart || (this.selectedStart && this.selectedEnd)) {
        this.selectedStart = this.prepareSelection(gregorianParts, 'start');
        this.selectedEnd = null;
      } else {
        const candidate = this.prepareSelection(gregorianParts, 'end');
        if (compareDateTimeParts(candidate, this.selectedStart) < 0) {
          this.selectedEnd = this.selectedStart;
          this.selectedStart = candidate;
        } else {
          this.selectedEnd = candidate;
        }
      }
    } else {
      this.selectedStart = this.prepareSelection(gregorianParts, 'start');
      this.selectedEnd = null;
    }

    this.emitChange();
    return true;
  }

  setTime(hour, minute, target = 'start') {
    const nextHour = clampInteger(hour, 0, 23);
    const nextMinute = clampInteger(minute, 0, 59);

    if (!this.selectedStart) {
      this.selectedStart = { ...getTodayGregorian(), hour: 0, minute: 0 };
    }

    if (target === 'end') {
      if (!this.selectedEnd) {
        this.selectedEnd = { ...this.selectedStart };
      }
      this.selectedEnd = { ...this.selectedEnd, hour: nextHour, minute: nextMinute };
    } else {
      this.selectedStart = { ...this.selectedStart, hour: nextHour, minute: nextMinute };
    }

    this.emitChange();
    return true;
  }

  setDateFromValue(value, sourceCalendar) {
    const calendar = sourceCalendar || this.resolvedOptions.calendar;
    const normalizeInput = this.resolvedOptions.normalizeInput;
    let nextStart = null;
    let nextEnd = null;

    if (this.resolvedOptions.mode === 'range') {
      const parsed = parseRangeInputToGregorian(
        value,
        calendar,
        this.resolvedOptions.rangeSeparator,
        normalizeInput
      );
      nextStart = parsed.start;
      nextEnd = parsed.end;
    } else {
      nextStart = parseInputToGregorian(value, calendar, normalizeInput);
    }

    if (!nextStart || this.isDateDisabled(nextStart)) {
      return false;
    }
    if (nextEnd && this.isDateDisabled(nextEnd)) {
      return false;
    }

    const changed = compareDateTimeParts(this.selectedStart, nextStart) !== 0
      || compareDateTimeParts(this.selectedEnd, nextEnd) !== 0;

    this.selectedStart = nextStart;
    this.selectedEnd = nextEnd;
    this.syncViewTo(nextStart);

    if (changed) {
      this.emitChange();
    }
    return changed;
  }

  setToday() {
    const today = getTodayGregorian();
    this.syncViewTo(today);
    if (!this.isDateDisabled(today)) {
      this.selectDate(today);
      return true;
    }
    return false;
  }

  clear() {
    this.selectedStart = null;
    this.selectedEnd = null;
    this.hoveredDate = null;
    this.emitChange();
    return true;
  }

  setHoveredDate(gregorianParts) {
    this.hoveredDate = gregorianParts ? { ...gregorianParts } : null;
    return this.hoveredDate;
  }

  navigateMonth(delta) {
    const shifted = shiftMonth(
      this.resolvedOptions.calendar,
      this.viewYear,
      this.viewMonth,
      delta
    );
    this.viewYear = shifted.year;
    this.viewMonth = shifted.month;
    return shifted;
  }

  navigateYear(delta) {
    this.viewYear += delta;
    return { year: this.viewYear, month: this.viewMonth };
  }

  setView(year, month) {
    this.viewYear = year;
    this.viewMonth = month;
    return { year: this.viewYear, month: this.viewMonth };
  }

  setViewMode(mode) {
    this.viewMode = mode;
    return this.viewMode;
  }

  isDateSelected(gregorianParts) {
    if (!gregorianParts) {
      return false;
    }
    return (this.selectedStart != null && compareDateParts(gregorianParts, this.selectedStart) === 0)
      || (this.selectedEnd != null && compareDateParts(gregorianParts, this.selectedEnd) === 0);
  }

  isRangeStart(gregorianParts) {
    return gregorianParts != null
      && this.selectedStart != null
      && compareDateParts(gregorianParts, this.selectedStart) === 0;
  }

  isRangeEnd(gregorianParts) {
    return gregorianParts != null
      && this.selectedEnd != null
      && compareDateParts(gregorianParts, this.selectedEnd) === 0;
  }

  isDateInRange(gregorianParts) {
    if (!gregorianParts || !this.selectedStart) {
      return false;
    }
    const endpoint = this.selectedEnd || this.hoveredDate;
    if (!endpoint) {
      return false;
    }
    const start = compareDateParts(this.selectedStart, endpoint) <= 0 ? this.selectedStart : endpoint;
    const end = start === this.selectedStart ? endpoint : this.selectedStart;
    return compareDateParts(gregorianParts, start) >= 0
      && compareDateParts(gregorianParts, end) <= 0;
  }

  getResult() {
    const resolved = this.resolvedOptions;
    if (resolved.mode === 'range') {
      if (!this.selectedStart) {
        return null;
      }
      const start = buildDatePayload(this.selectedStart, resolved);
      const end = buildDatePayload(this.selectedEnd, resolved);
      const separator = resolved.rangeSeparator ?? ' - ';
      return {
        start,
        end,
        display: end ? `${start.display}${separator}${end.display}` : start.display,
        output: end ? `${start.output}${separator}${end.output}` : start.output
      };
    }
    return buildDatePayload(this.selectedStart, resolved);
  }

  emitChange() {
    if (typeof this.options.onChange === 'function') {
      this.options.onChange(this.getResult());
    }
  }
}
