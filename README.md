# fwg.fyi

Two published pages, one set of facts.

| | |
|---|---|
| `index.html` | the map — [fwg.fyi](https://fwg.fyi) |
| `data/profile.json` | **the single source of truth** |
| `data/road-to-london.json` | the marathon plan and the runs done — written every evening by `bin/road-daily.sh`, never by hand |
| `../fwg-cv/cv.html` | the boring version — **private**, lives in a sibling folder that is never pushed. See [The CV is private](#the-cv-is-private) |

## The road to London updates itself

Every evening at 22:00 launchd (`~/Library/LaunchAgents/fyi.fwg.road-to-london.plist`) runs
`bin/road-daily.sh`. It asks `~/Documents/Dev/training-plan` for the plan and the runs Garmin has
recorded (`training-plan road`: the saved session only, never a sign-in), regenerates and checks,
and commits and pushes only if something changed and only the road's two files changed.

It works in a copy of the site of its own (`~/Library/Application Support/fwg-road-to-london/fwg`),
reset to GitHub's `main` at the start of every run, so it never touches this folder. Its commits go
straight to GitHub: **pull before editing here**. A failed run publishes nothing, says why in
`~/Library/Logs/fwg-road-to-london.log` and shows a notification. Run it by hand the same way.

## Changing anything factual

Edit `data/profile.json`, then:

```sh
npm run gen      # writes the generated regions into index.html and ../fwg-cv/cv.html,
                 # and re-prints the CV PDF (needs Chrome installed)
npm run check    # proves every file on this machine, and the PDF, agree with the data,
                 # and that nothing private is in the repo (the pre-push hook runs this)
npm test         # the renderers' unit tests
```

Never hand-edit between a `<!-- gen:… -->` and its `<!-- /gen -->` — the next `gen` overwrites it.
Everything outside those markers is hand-written and yours: the map's design and game logic, the
quest-log prose, and the Hall of Allies testimonial all live in `index.html`.

### What is shared, and what isn't

Only **facts** are shared. Voice is not: a build carries `blurb` for the site and `cvBullets` for the
CV, because a quest-log paragraph and a CV bullet should not read the same. The data holds no
`surfaces: […]` flags either — each page renders the entities it speaks for.

- **Both:** the builds, the current role's title and employer, and the contact payloads.
- **Site only:** the race calendar, and the quest-log narrative.
- **CV only:** previous roles, education, and interests.

### Two things that are derived, not stored

Race `done`/`upcoming` and each tick's position on the year bar are computed from the date when you
run `gen`. **So the day after a race, `check` will go red** — that is not drift, it is the calendar
moving. Run `npm run gen` and commit.

Build badges (`BUILDING` / `WRAPPED · JUL 2026`) come from a build's `end` date the same way.

## Contact details

Phone and email are base64 in `data/profile.json` and reach both pages as `data-enc` attributes —
never as plaintext in the page source. `check` fails the build if a readable one ever appears.

The map reveals them on tap. The CV fills them in on load instead, because a printed CV has to carry
them — verified: a headless print does include them.

## Enable the pre-push guard

Once per clone:

```sh
git config core.hooksPath bin/hooks
```

## The CV is private

This repo is public and is what Pages serves, so anything committed here is on the internet. The CV
is kept out of it: `cv.html`, `Freddie_Gebbett_CV.pdf` and its `.stamp` live in `../fwg-cv/`
(override with `FWG_CV_HOME=/path/to/folder`), a sibling folder with its own local git and no remote.

`bin/home.mjs` is the one place that knows a surface has a *home* — `published` (here) or `private`
(the sibling). A private home that resolves inside the repo is refused outright. `gen` and `check`
skip a surface whose home is missing on this machine, so a fresh clone of the site still passes the
pre-push guard without ever seeing the CV — unless `FWG_CV_HOME` was set and points nowhere, which
fails.

`check` also refuses to let the repo track any file a private surface owns, any PDF at all, or any
file carrying the decoded phone number or email address.

**History:** versions before October 2026 committed the PDF and `cv.html`, and older pages carried
the contacts in plain text. History was rewritten on 22 Oct 2026 (`git filter-repo`) to drop the CV
files and redact both contacts, so no branch reaches them. GitHub can still serve the orphaned commits
by hash until its support team purges them.

On the map, the CV row is a request: a visitor leaves their email (and a line about why), and
Web3Forms emails it to the site's contact address with the requester as reply-to. Sending the PDF
is a human step — reply to that email with `../fwg-cv/Freddie_Gebbett_CV.pdf` attached. The form's
access key is public by design (it only addresses the inbox) and is hand-written in `index.html`;
`check` fails if it is not a real key.

### The PDF

`Freddie_Gebbett_CV.pdf` is a **generated artefact, never a source**. `npm run gen` re-prints it
from `cv.html` whenever that page has changed, which means **`gen` needs a Chromium-based browser
installed locally** (Chrome, Chromium, Edge or Brave). It also writes `Freddie_Gebbett_CV.pdf.stamp`,
a hash of the page it printed.

`npm run check` compares that stamp to the current `cv.html` and fails if the PDF was built from an
older version. **Checking only hashes, so it needs no browser** and works on any machine.

The print CSS is tuned to hold everything on one A4 page; if you add much more, re-check that it
still does.

## Publishing

Push `main` — GitHub Pages serves it. `CNAME` holds the domain.

## The "Send CV" link

Each CV-request email carries a **Send CV** link (added by the form script when `SEND_CV_URL` in
`index.html` is set). It opens `apps-script/send-cv.gs`, a web app in the personal Google account,
deployed *Execute as: Me · Who has access: Only myself* — nobody else can run it. The page confirms
the address (and warns if it was already sent), and the button emails the CV PDF it carries.

After `npm run gen` re-prints the PDF, run `bin/send-cv-deploy.sh` (needs `clasp login` once) — it
pushes the new PDF into the same deployment, so the link never changes.
