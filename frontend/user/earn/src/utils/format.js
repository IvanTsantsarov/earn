const FF_MAX_SIGNIFICANT = 8
const FF_TOTAL_MIN_VALUE = 0.000000000000000001
const FF_MINMIN_FRAC_VALUE = 0.00001
const FF_MAX_FRACTION_DIGITS = 5

export function formatFloat(value, strNan = 'NaN') {
    if (!isFinite(value)) return strNan; // Handle Infinity and NaN cases

    const absValue = Math.abs(value)

    // total zero
    if (absValue < FF_TOTAL_MIN_VALUE) {
      return '0'
    }

    // for exponential display like 1e-10
    if( absValue < FF_MINMIN_FRAC_VALUE ) {
      // console.log('toExponential:' + value); // trash
      return value.toExponential(FF_MAX_FRACTION_DIGITS);
    }

    // when smaller the 0.0 
    if( absValue < 1.0 ) {
      // console.log('toFixed:' + value); // trash
      return parseFloat(value.toFixed(FF_MAX_FRACTION_DIGITS)).toString()
    }

    // the last case when > 0
    // console.log('toLocaleString:' + value); // trash
    return value.toLocaleString('en', { maximumSignificantDigits: FF_MAX_SIGNIFICANT});
}

export function dateUTC2Local(dateString, hasSeconds=true) {
  // Split date and time
  let [datePart, timePart] = dateString.split(" ");
  let [day, month, year] = datePart.split("/").map(Number);
  let [hours, minutes, seconds] = timePart.split(":").map(Number);

  // Adjust the two-digit year to four-digit (assuming 20xx)
  year += (year < 50 ? 2000 : 1900);

  // Create a Date object (interpreted as UTC when using Date.UTC, but then adjusted to local time)
  let utcDate = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));

  // Convert UTC date to local time
  let localDate = new Date(utcDate.getTime());

  // Format back to "dd/mm/yy hh:mm:ss"
  const pad = (num) => String(num).padStart(2, "0");

  let formattedDate = `${pad(localDate.getDate())}/${pad(localDate.getMonth() + 1)}/${pad(localDate.getFullYear() % 100)}`;
  let formattedTime = ''
  if( hasSeconds )
    formattedTime = `${pad(localDate.getHours())}:${pad(localDate.getMinutes())}:${pad(localDate.getSeconds())}`;
  else
    formattedTime = `${pad(localDate.getHours())}:${pad(localDate.getMinutes())}`;

  return `${formattedDate} ${formattedTime}`;
}

export function dateLocal2UTC(localDate) {
  // Extract UTC date components
  let day = localDate.getUTCDate();
  let month = localDate.getUTCMonth() + 1; // Months are zero-based
  let year = localDate.getUTCFullYear() % 100; // Get last two digits of the year

  // Format date as "dd.mm.yy"
  const pad = (num) => String(num).padStart(2, "0");
  return `${pad(day)}.${pad(month)}.${pad(year)}`;
}