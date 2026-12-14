// @ts-check
import { test } from "node:test"
import assert from "node:assert/strict"

import { Render } from "./render.mjs"

/** @type {import("./profile.mjs").Build} */
const live = {
  name: "Lantern",
  start: "2026-08-01",
  end: null,
  blurb: "A reading light for night shifts.",
  metrics: [],
  cvBullets: [],
}

test("a live build reads as BUILDING and carries only its blurb", () => {
  assert.equal(
    Render.builds([live]),
    [
      `<div class="b-row">`,
      `  <div class="b-head"><span class="b-name">Lantern</span> <span class="badge">BUILDING</span></div>`,
      `  <p class="lead">A reading light for night shifts.</p>`,
      `</div>`,
    ].join("\n"),
  )
})

test("a finished build stamps its own wrap-up month and lists its metrics", () => {
  const annabel = {
    ...live,
    name: "Annabel AI",
    end: /** @type {import("./profile.mjs").IsoDate} */ ("2026-07-31"),
    blurb: "An AI receptionist for dentists.",
    metrics: [{ n: "10+", label: "practices onboarded", note: " across 3 London boroughs" }],
    coda: "On to the next.",
  }

  assert.equal(
    Render.builds([annabel]),
    [
      `<div class="b-row">`,
      `  <div class="b-head"><span class="b-name">Annabel AI</span> <span class="badge done">WRAPPED · JUL 2026</span></div>`,
      `  <p class="lead">An AI receptionist for dentists.</p>`,
      `  <ul class="stats3">`,
      `    <li><span class="n">10+</span> <span><b>practices onboarded</b> across 3 London boroughs</span></li>`,
      `  </ul>`,
      `  <p class="lead">On to the next.</p>`,
      `</div>`,
    ].join("\n"),
  )
})

test("escapes text that would otherwise inject markup", () => {
  assert.match(Render.builds([{ ...live, name: "Fish & Chips" }]), /Fish &amp; Chips/)
})

test("the office line names the current role and links the employer", () => {
  const role = {
    org: "Lawhive",
    orgHref: "https://lawhive.co.uk",
    title: "Office & Engagement Manager",
    start: /** @type {import("./profile.mjs").IsoDate} */ ("2026-02-01"),
    end: null,
    bullets: [],
    siteBlurb: "I keep a fast-moving legal-tech team running.",
  }

  assert.equal(
    Render.officeLine(role),
    `<p class="lead"><b>Office &amp; Engagement Manager at <a class="link" href="https://lawhive.co.uk">Lawhive</a></b>. I keep a fast-moving legal-tech team running.</p>`,
  )
})

/** @param {string} name @param {string} date */
const race = (name, date) => ({ name, date: /** @type {import("./profile.mjs").IsoDate} */ (date) })

test("a race that has been run is marked done; one still ahead is not", () => {
  const races = [race("London Marathon", "2026-04-26"), race("Valencia Half", "2026-12-02")]

  assert.equal(
    Render.raceList(races, "2026-08-27"),
    [
      `<li class="done"><span class="dot"></span> LONDON MARATHON <span class="when">· 26 APR</span></li>`,
      `<li class="up"><span class="dot"></span> VALENCIA HALF <span class="when">· 2 DEC</span></li>`,
    ].join("\n"),
  )
})

test("the road is handed to the page's script whole, and cannot close the script early", () => {
  const road = /** @type {import("./road.mjs").RoadData} */ ({
    start: "2026-11-09",
    race: "2027-04-24",
    planned: [{ date: "2027-04-24", name: "Marathon </script> Race", km: 42.2 }],
    done: [],
  })

  const region = Render.roadData(road)

  assert.match(region, /^<script type="application\/json" id="roadData">/)
  assert.equal(region.match(/<\/script>/g)?.length, 1)
  assert.deepEqual(JSON.parse(region.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "")), road)
})

test("a save-point row names the destination and says what it is", () => {
  const links = [{ name: "LinkedIn", desc: "Work history", href: "https://www.linkedin.com/in/x/" }]

  assert.equal(
    Render.linkRows(links),
    [
      `<a class="lrow" href="https://www.linkedin.com/in/x/" target="_blank" rel="noopener noreferrer">`,
      `  <span class="l"><span class="name">LINKEDIN</span><span class="desc">Work history</span></span>`,
      `  <span class="arr" aria-hidden="true">▸</span>`,
      `</a>`,
    ].join("\n"),
  )
})

test("the CV's profile section lists skills on their own line under the headline", () => {
  assert.equal(
    Render.cvHeadline({ headline: "Ops generalist. More at fwg.fyi.", skills: ["Operations", "Partnerships & supplier negotiation"] }),
    [
      `<p class="lead">Ops generalist. More at <a href="https://fwg.fyi"><b>fwg.fyi</b></a>.</p>`,
      `<p class="lead skills"><b>Skills:</b> Operations · Partnerships &amp; supplier negotiation</p>`,
    ].join("\n"),
  )
})

test("a profile with no skills renders the headline alone", () => {
  assert.equal(Render.cvHeadline({ headline: "Ops generalist.", skills: [] }), `<p class="lead">Ops generalist.</p>`)
})
