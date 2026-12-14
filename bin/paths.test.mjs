// @ts-check
import { test } from "node:test"
import assert from "node:assert/strict"
import { cpSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

// The evening job keeps its copy of the site under "Application Support", so a space in the path must not break loading the data.
test("the site's data loads from a folder whose path has a space in it", async () => {
  const site = mkdtempSync(join(tmpdir(), "fwg with space "))

  try {
    cpSync(new URL("../bin", import.meta.url), join(site, "bin"), { recursive: true })
    cpSync(new URL("../data", import.meta.url), join(site, "data"), { recursive: true })

    const { Profile } = await import(pathToFileURL(join(site, "bin", "profile.mjs")).href)
    const { Road } = await import(pathToFileURL(join(site, "bin", "road.mjs")).href)

    assert.ok(Profile.load().roles.length > 0)
    assert.ok(Road.load().planned.length > 0)
  } finally {
    rmSync(site, { recursive: true, force: true })
  }
})
