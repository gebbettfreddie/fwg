// @ts-check
import { test } from "node:test"
import assert from "node:assert/strict"

import { Road } from "./road.mjs"

const road = () => ({
  start: "2026-11-09",
  race: "2027-04-24",
  planned: [
    { date: "2026-11-09", name: "7km Easy Run", km: 7 },
    { date: "2027-04-24", name: "Marathon Race", km: 42.2 },
  ],
  done: [{ date: "2026-11-14", km: 10 }],
})

test("reads the road as training-plan writes it", () => {
  assert.deepEqual(Road.parse(road()), road())
})

test("the data file the evening job writes is a road", () => {
  const loaded = Road.load()

  assert.ok(loaded.planned.length > 0)
  assert.equal(loaded.planned.at(-1)?.date, loaded.race)
})

test("refuses a road whose runs are not dated, rather than drawing them at zero", () => {
  const broken = road()
  broken.done[0].date = "soon"

  assert.throws(() => Road.parse(broken), /done\[0\]\.date must be YYYY-MM-DD/)
})

test("refuses a run without a distance, since a bar is as tall as its run", () => {
  const broken = /** @type {any} */ (road())
  broken.planned[1].km = "42.2"

  assert.throws(() => Road.parse(broken), /planned\[1\]\.km must be a positive number/)
})

test("refuses a road that ends anywhere but on race day", () => {
  assert.throws(() => Road.parse({ ...road(), race: "2027-04-25" }), /race must be the last planned run/)
})

test("refuses a road that starts anywhere but on the plan's first run", () => {
  assert.throws(() => Road.parse({ ...road(), start: "2026-11-01" }), /start must be the first planned run's date/)
})

test("refuses runs out of date order, since the page lists the latest and the next by position", () => {
  const shuffled = road()
  shuffled.planned.reverse()

  assert.throws(() => Road.parse({ ...shuffled, start: "2027-04-24", race: "2026-11-09" }), /planned must be in date order/)
})

test("refuses a run done off the road, which would be drawn outside the chart", () => {
  const off = road()
  off.done.push({ date: "2027-05-02", km: 5 })

  assert.throws(() => Road.parse(off), /done\[1\] must fall between start and race/)
})
