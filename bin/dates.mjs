// @ts-check

/**
 * Date formatting for the generated surfaces. Deliberately string-only — no `Date` parsing,
 * so a build in one timezone can never render a different month from a build in another.
 */

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

/** @param {string} iso */
const parts = (iso) => {
  const [year, month, day] = iso.split("-")
  if (!year || !month || !day) throw new Error(`NotAnIsoDate: ${iso}`)

  return { year, month: Number(month), day: Number(day) }
}

export const Dates = {
  /** "2026-07-31" -> "JUL 2026" */
  monthYearUpper(iso) {
    const { year, month } = parts(iso)

    return `${MONTHS_SHORT[month - 1].toUpperCase()} ${year}`
  },

  /** "2026-02-01" -> "February 2026" */
  monthYearLong(iso) {
    const { year, month } = parts(iso)

    return `${MONTHS_LONG[month - 1]} ${year}`
  },

  /** "2026-04-26" -> "26 Apr" */
  dayMonth(iso) {
    const { month, day } = parts(iso)

    return `${day} ${MONTHS_SHORT[month - 1]}`
  },

  /** "2026-12-02" -> "2 DEC" */
  dayMonthUpper(iso) {
    return Dates.dayMonth(iso).toUpperCase()
  },

  /**
   * @param {string} iso
   * @param {string} today
   * @returns {boolean}
   */
  hasPassed(iso, today) {
    return iso < today
  },
}
