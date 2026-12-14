// @ts-check
import { test } from "node:test"
import assert from "node:assert/strict"

import { Dates } from "./dates.mjs"

test("reads a race day the way the calendar does, with no leading zero", () => {
  assert.equal(Dates.dayMonthUpper("2026-12-02"), "2 DEC")
  assert.equal(Dates.dayMonth("2026-04-26"), "26 Apr")
})

test("refuses a date it cannot parse rather than printing nonsense", () => {
  assert.throws(() => Dates.dayMonth("soon"), /NotAnIsoDate/)
})
