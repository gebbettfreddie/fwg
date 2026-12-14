// @ts-check
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

/**
 * The road to London, as `training-plan road` writes it to data/road-to-london.json. README →
 * "The road to London updates itself".
 *
 * @typedef {import("./profile.mjs").IsoDate} IsoDate
 * @typedef {{ date: IsoDate, name: string, km: number }} PlannedRun
 * @typedef {{ date: IsoDate, km: number }} RunDone
 * @typedef {{ start: IsoDate, race: IsoDate, planned: PlannedRun[], done: RunDone[] }} RoadData
 */

export class RoadInvalid extends Error {
  /** @param {string} field @param {string} reason */
  constructor(field, reason) {
    super(`${field} ${reason}`)
    this.name = "RoadInvalid"
    this.field = field
  }
}

const ISO = /^\d{4}-\d{2}-\d{2}$/

/** @param {unknown} value @param {string} field @returns {IsoDate} */
const isoDate = (value, field) => {
  if (typeof value !== "string" || !ISO.test(value)) throw new RoadInvalid(field, `must be YYYY-MM-DD, got ${JSON.stringify(value)}`)

  return /** @type {IsoDate} */ (value)
}

/** @param {unknown} value @param {string} field @returns {number} */
const distance = (value, field) => {
  if (typeof value !== "number" || !(value > 0)) throw new RoadInvalid(field, `must be a positive number of km, got ${JSON.stringify(value)}`)

  return value
}

/** @param {unknown} value @param {string} field @returns {Record<string, unknown>[]} */
const list = (value, field) => {
  if (!Array.isArray(value)) throw new RoadInvalid(field, "must be an array")

  return value
}

/** @param {{ date: IsoDate }[]} runs @param {string} field */
const inDateOrder = (runs, field) => {
  if (runs.some((run, i) => i > 0 && run.date < runs[i - 1].date)) throw new RoadInvalid(field, "must be in date order")
}

export const Road = {
  /**
   * @param {string} [path]
   * @returns {RoadData}
   * @throws {RoadInvalid}
   */
  load(path = fileURLToPath(new URL("../data/road-to-london.json", import.meta.url))) {
    return Road.parse(JSON.parse(readFileSync(path, "utf8")))
  },

  /**
   * @param {any} raw
   * @returns {RoadData}
   * @throws {RoadInvalid}
   */
  parse(raw) {
    const planned = list(raw.planned, "planned").map((run, i) => {
      if (typeof run.name !== "string" || !run.name.trim()) throw new RoadInvalid(`planned[${i}].name`, "must be a non-empty string")

      return { date: isoDate(run.date, `planned[${i}].date`), name: run.name, km: distance(run.km, `planned[${i}].km`) }
    })
    const done = list(raw.done, "done").map((run, i) => ({ date: isoDate(run.date, `done[${i}].date`), km: distance(run.km, `done[${i}].km`) }))
    const start = isoDate(raw.start, "start")
    const race = isoDate(raw.race, "race")

    inDateOrder(planned, "planned")
    inDateOrder(done, "done")
    if (planned[0]?.date !== start) throw new RoadInvalid("start", "must be the first planned run's date")
    if (planned.at(-1)?.date !== race) throw new RoadInvalid("race", "must be the last planned run's date")
    done.forEach((run, i) => {
      if (run.date < start || run.date > race) throw new RoadInvalid(`done[${i}]`, `must fall between start and race, got ${run.date}`)
    })

    return { start, race, planned, done }
  },
}
