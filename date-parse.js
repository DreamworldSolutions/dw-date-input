import dayjs from "dayjs/esm/index.js";

/**
 *
 * @param {String} value input date in string in any below format
 *  - dd/mm/yyyy (or mm/dd/yyyy)
 *  - dd-mm-yyyy (or mm-dd-yyyy)
 *  - yyyy-mm-dd
 *  - yyyy/mm/dd
 *  - DD MMM, YYYY
 *  - DD MMM YYYY
 *  - MMM DD, YYYY
 *  - MMM DD YYYY
 * @param {String} format date format
 * @returns {String} parsed date in dd/mm/yyyy (default), mm/dd/yyyy
 */
export const dateParse = (value, format) => {
  value = value || "";
  value = value.trim();
  let date;
  if(!isNaN(value)) {
    date = parseSamrtFormat(value, format);
  } else {
    date = parseDate(value, format);
  }

  if(dayjs(date, format, true).isValid()) {
    return date;
  }

  date = parseDate(value.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '), format);
  return dayjs(date, format, true).isValid() ? date: null;
};

const knownFormats = [
  "DD/MM/YYYY",
  "MM/DD/YYYY",
  "DD-MM-YYYY",
  "MM-DD-YYYY",
  "YYYY-MM-DD",
  "YYYY/MM/DD",
  "DD / MM / YYYY",
  "MM / DD / YYYY",
  "DD - MM - YYYY",
  "MM - DD - YYYY",
  "YYYY - MM - DD",
  "YYYY / MM / DD",
  "DD MMM, YYYY",
  "DD MMM YYYY",
  "MMM DD, YYYY",
  "MMM DD YYYY",
  "MMMM D, YYYY",
  "MMMM DD, YYYY",
];

const sortKnownFormats = [
  "D MMMM",
  "MMMM D",
  "D MMM",
  "MMM D",
  "D MM",
  "MM D",
  "D M",
  "M D",
  "DD MMMM",
  "MMMM DD",
  "DD MMM",
  "MMM DD",
  "DD MM",
  "MM DD",
  "M DD",
  "DD M",
  "DD/MM",
  "MM/DD",
  "M/DD",
  "DD/M",
  "DD / MM",
  "MM / DD",
  "M / DD",
  "DD / M",
];

const parseDate = (value, format) => {
  // Company format first, so 10/13/2026 can't pass as MM/DD in a DD/MM company and roll over to January.
  const normalized = value
  .replace(/\s*[\/-]\s*/g, format.charAt(2))
  .replace(/\b\d\b/g, '0$&');
  if(dayjs(normalized, format, true).isValid()) {
    return normalized;
  }

  // No year typed: keep the company's day/month order, so 1/12 is 1 December in a DD/MM company, not 12 January.
  const currentYearDate = `${normalized}${format.charAt(2)}${dayjs().get('year')}`;
  if(dayjs(currentYearDate, format, true).isValid()) {
    return currentYearDate;
  }

  const unambiguous = dayjs(value, knownFormats.filter(f => /^YYYY|MMM/.test(f)), true);
  if(unambiguous.isValid()) {
    return unambiguous.format(format);
  }

  if(dayjs(value, sortKnownFormats, true).isValid()) {
    const date = dayjs(value, sortKnownFormats, true).format(format);
    const month = dayjs(date, format).get('month') + 1;
    return dayjs(date, format).set('year', dayjs().get('year')).format(format);
  }
  return "";
}

const parseSamrtFormat = (value, format) => {
  let date = getParseDate(value, false, format);
  if (+date.day === 0) {
    return '';
  }
  const daysInMonth = dayjs(`${date.year}-${date.month}`, ['YYYY-MM', 'YYYY-M'], true).daysInMonth();
  if(daysInMonth && !isNaN(daysInMonth) && daysInMonth < date.day) {
    date = getParseDate(value, true, format);
  }
  // Month 0 doesn't exist: dayjs would roll it back to December of last year.
  if (+date.month === 0) {
    return '';
  }
  return dayjs().year(date.year).month(+date.month - 1).date(date.day).format(format);
};

const getParseDate = (value, onlyFirstDate, format) => {
  const month = findMonth(value, onlyFirstDate, format) || dayjs().get('month') + 1;
  return {
    day: findDate(value, onlyFirstDate, format) || dayjs().get('date'),
    month: month,
    year: findYear(value, onlyFirstDate, format) || dayjs().get('year')
  }
}

const findDate = (value, onlyFirstDate, format) => {
  if(!value) {
    return '';
  }

  if(value.length === 1) {
    return value
  }

  if(onlyFirstDate) {
    return value.charAt(0);
  }

  if(format === "MM/DD/YYYY") {
    if (value.length === 2 && +value > 12 ) {
      return value.charAt(1)
    }
    const nDate = value.charAt(2) + value.charAt(3);
    return +nDate > 31 ? value.charAt(0): nDate;
  }
  
  const nDate = (value.charAt(0) + value.charAt(1));
  return +nDate > 31 ? value.charAt(0): nDate;
}

const findMonth = (value, onlyFirstDate, format) => {
  const replaceValue = value.replace(new RegExp(`^${findDate(value, onlyFirstDate, format)}`), '');
  if(!replaceValue) {
    return '';
  }

  if(replaceValue.length === 1) {
    return (replaceValue);
  }

  const nMonth = replaceValue.charAt(0) + replaceValue.charAt(1);
  return +nMonth > 12 ? (replaceValue.charAt(0)): nMonth;
}

const findYear = (value, onlyFirstDate, format) => {
  const dayAndMonth = format === "MM/DD/YYYY" ? `${findMonth(value, onlyFirstDate, format)}${findDate(value, onlyFirstDate, format)}` : `${findDate(value, onlyFirstDate, format)}${findMonth(value, onlyFirstDate, format)}`;
  const replaceValue = value.replace(new RegExp(`^${dayAndMonth}`), '');
  if(!replaceValue) {
    return '';
  }

  return replaceValue.length < 4 ? '' + (2000 + (+replaceValue)): replaceValue.slice(0, 4);
}