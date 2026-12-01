# Chronos World History Atlas

Chronos is a React, Vite and TypeScript atlas of selected world histories from 3300 BCE through 2000 CE. It supports independent adult reading and exploration with an adult for ages 10–14. Start at 200 CE to compare the Eastern Han watchtower and the Colima temple model, record a claim, and revisit it from the Notebook.

**Public atlas:** [https://chronos-atlas-five.vercel.app/](https://chronos-atlas-five.vercel.app/). Open the [200 CE lesson](https://chronos-atlas-five.vercel.app/?page=lesson-200), the [Notebook](https://chronos-atlas-five.vercel.app/?page=notebook), and the [print catalog](https://chronos-atlas-five.vercel.app/?print=catalog). The [November 19 production receipt](docs/redesign/releases/2026-11-19-production.json) records the live checks for that lesson, the notebook, and all 140 PDFs in the catalog.

## Run locally

Double-click **Start Chronos.command** in this project folder to build and open Chronos at [127.0.0.1:4383](http://127.0.0.1:4383/). Keep its Terminal window open while reading. Press Control-C to stop the server. It uses this Mac's Node.js and Python 3. Build errors are recorded in `output/local-launch/build.log`.

The Notebook saves entries in this browser at this address. Export and import the notebook when moving entries to another browser, device, or address. Source links to museums and archives need an internet connection.

## Build the application

```sh
npm ci
npm run build
npm run dev -- --host 127.0.0.1 --port 4382
```

A source checkout supports live print views. The complete PDF download library comes from a separate, versioned print archive.

## Add the downloadable PDFs

Copy the print ZIP supplied with the matching release. Check its inventory and install it into a new build directory using the same source revision. The November 19 archive includes the 200 CE worksheet and Kuk reader. Individual files are available from the [public print catalog](https://chronos-atlas-five.vercel.app/?print=catalog).

```sh
npm run print:verify -- --archive /path/to/chronos-print-revision.zip
npm run build:release -- --archive /path/to/chronos-print-revision.zip \
  --out output/full-release/site
python3 scripts/launch_atlas.py --root output/full-release/site --open
```

The archive contains each PDF and exact hashes for its catalog and corpus. The full build verifies every file before installing it and writes `print-release-receipt.json` with the source and entry bundle identities. The catalog offers PDF downloads when its revision matches the active corpus. Use the same origin as the regular local launcher to keep access to its notebook. See [rendering and packaging instructions](docs/redesign/ACTIVITY-PRINT.md) for generating a new archive.

## Review the candidate

```sh
ATLAS_REPORT_DIR=output/current-candidate/browser ATLAS_COVERAGE_DIR=output/current-candidate/coverage-atlas npm run check:candidate
```

Use a fresh report directory for each check. Browser print checks render into that directory and verify the catalog and released PDFs stayed byte-for-byte identical.

## Evidence and remaining work

Content is authored in the chapter and shared registries under `scripts/redesign/content-canonical/`; the manifest records each record's owner and stable delivery order. See [content ownership](docs/redesign/CONTENT-OWNERSHIP.md). `src/atlas` renders the generated delivery files. The inherited `src/data` remains research and is excluded from teaching runtime. All 1,274 legacy dispositions remain accounted for. Source locators, consultation scopes, media rights and checksums are retained in manifests and dated packets. Content status “published” means included in this local build. Revisioned media and journey records retain immediate navigation/provenance with visible load failure/retry; full corpus and print remain complete.

Independent historian/community assessment, real adult/family use, human screen-reader testing, physical-device behavior and physical print inspection remain open. Internal author-team source review and automated checks do not supply those acceptance results. Switching models alone does not supply them. Abstract-only, inaccessible, uncollated, image-date and source-copy uncertainties remain explicit.

## Earlier verification

**Full tracker review, November 6:** all 65 tasks and 635 detailed entries reconciled; no further autonomous implementation repair identified. See [remaining human, deployment and WebKit endpoints](docs/redesign/review/FULL-TRACKER-AUDIT-2026-11-06.md). Application bytes and prior archives are unchanged.

Latest local follow-up: [WebKit investigation and tracker corrections](docs/redesign/review/WEBKIT-FOLLOWUP-2026-11-06.md). Standard navigation passes in all three engines; a reproduced WebKit document-replacement diagnostic remains open. No deployment or human acceptance is implied.

The **November 6 gzip successor** passes all 12 unchanged local timing trials (worst illustrated view 2,395 ms; search opening 146 ms; selection 81 ms), 719 tests and three-engine navigation/loading/accessibility checks. Startup loading and repeated search work were reduced; the historical corpus and all 138 PDFs are unchanged. See the [gzip review](docs/redesign/review/GZIP-PERFORMANCE-2026-11-06.md) and current tracker for exact build identities, retained failed diagnostics and remaining scopes. Human testing and deployment/hosted verification remain open.

**Completion program in progress, November 6:** [Detailed plan and acceptance endpoints](docs/redesign/COMPLETION-PLAN-2026-11-04.md) · [Task and coverage tracker](docs/redesign/COMPLETION-TRACKER-2026-11-04.json). Covers the full improvement scope, including adult-guided learning for ages 10–14. Local implementation and review preparation are verified for the candidate identified below; human acceptance and final release remain open.

[Current inventory](docs/redesign/CURRENT-STATE.json) is generated with `python3 scripts/completion/current-state.py`. Counts describe authored coverage, not historical completeness or independent approval. [Implementation status](docs/redesign/IMPLEMENTATION-2026-11-04.md) records current work and its verification. The complete [completion plan](docs/redesign/COMPLETION-PLAN-2026-11-04.md) and [tracker](docs/redesign/COMPLETION-TRACKER-2026-11-04.json) distinguish local implementation from human acceptance and hosted release.

The regional expansion adds **56 of 56 planned regional readings and 84 of 84 dated snapshots**, covering all eight chapters. Eight new printable companions join the earlier 130 downloads. [Regional implementation and remaining scope](docs/redesign/review/REGIONAL-READINGS-2026-11-04.md) records the new work and its separate checks.

The earlier November 5 engineering pass added per-entry navigation/focus restoration, persistent investigation filters, explicit reading retries, protected pending-save drafts and canonical content ownership. The [navigation review](docs/redesign/review/NAVIGATION-ENGINEERING-2026-11-05.md) and [accessibility matrix](docs/redesign/review/ACCESSIBILITY-MATRIX.md) record three-engine coverage, native Chromium zoom and the remaining human checks. The fresh-install gate passed 703 current-atlas tests and 710-file build parity; that checkpoint preserved the historical corpus and all 138 PDFs. The subsequent November 5 remaining-plan pass changed one glossary definition and eight short PDFs, as recorded in its dated receipt below.

The subsequent November 5 pass added sourced map explanations, completed the glossary context review, repaired eight short activity PDFs and updated 130 PDF titles without changing their content. Its [November 5 verification receipt](output/remaining-plan-2026-11-05/verification.json) remains dated predecessor evidence. That catalog contained **138 PDFs / 2,066 pages**.

The [November 5 handoff](docs/redesign/REMAINING-WORK-2026-11-05.md), [November 6 verification receipt](output/gzip-performance-2026-11-06/verification.json) and [release-review receipt](output/release-review-2026-11-06-receipt.json) identify the local gzip candidate, exact review package, and the human and deployment checks pending at that point.

The earlier November 4 implementation checkpoint passed **645 current-atlas tests and 359 separately reported legacy tests**. A fresh locked-dependency build matched all 698 delivered files. That earlier catalog contained 130 PDFs, and the [local review archive](output/completion-2026-11-04/portable/chronos-review-1651adc70a4b.zip) passed fresh extraction and offline browser checks. That ZIP predates the regional expansion. The complete historical/editorial program remains open. Kevin removed the H01/H02 formative pilot gate; it is recorded as removed rather than passed.

The November 4 assessment passed the standard 936-test gate and the overlapping 577-test atlas suite, plus responsive browser checks. Those receipts describe the pre-implementation baseline. New implementation checks and limitations are recorded separately. Earlier content, print and packaging evidence remains in the [archived README](docs/reference/README-before-completion-2026-11-04.md) and dated handoffs.
