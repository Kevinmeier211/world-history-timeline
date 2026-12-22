# Print catalog and short activity packets

Eight two-page US Letter packets accompany the chapter learning contracts. The investigation page shows page counts and download sizes. All eight are below 1 MB, within the plan's 2 MB short-sheet target.

Each contains the selected question and activity, the required image or text evidence, space for an initial explanation, relevant source notes, facilitator guidance, a revisit prompt, source links and image credits. The activities reuse the existing dossier material. This pass checks selection, citation inclusion and layout; it is not a new independent historical review. Durations remain estimates awaiting readers.

Generate with `python3 scripts/completion/activity-pdfs.py` inside the resource launcher. Runtime inputs are the canonical corpus, `src/atlas/chapter-learning.json`, local media, Python ReportLab/Pillow/pypdf, Node Sharp, and the macOS Georgia regular/bold font files explicitly named in the script. Raster photographs receive print-only JPEG derivatives (maximum 1200 pixels, quality 90); SVG diagrams receive PNG derivatives. Original application image files remain unchanged. Review fine details at intended print size before physical-print acceptance.

The generator writes to `output/pdf/chronos-short-activities/`, checks US Letter geometry, nonblank extracted text, required evidence/source headings and size limits, and emits a SHA-256 manifest. Render all changed pages with Poppler and inspect them before copying the PDFs into `public/atlas/exports/` and updating `src/atlas/short-print-index.json` with their exact byte counts/hashes. That copy/update is deliberate: regeneration alone must not silently publish an unreviewed PDF into the application catalog.

The November 4 candidate has sixteen rendered/inspected pages. Extra-page layout defects were removed. The Nimrud source introduction was scoped to the selected excerpt; the Byzantium facilitator paragraph retains its separate ship-repair source. Those affected pages were re-rendered and checked. Browser checks verify the exact served bytes for every short PDF in Chromium, Firefox and WebKit.

The November 4 catalog contained 77 dossier readers, eight chapter bundles, 33 family sheets, eight short packets and four complete collections. The 130 served PDFs were checksum-verified. Individual readers used a 5 MB budget, chapter bundles used 10 MB, and family and short sheets used 2 MB. The later November 9 release verified 138 PDFs, including the additional regional companions.

The current catalog checks its corpus revision before listing downloadable PDFs. Live print views are available when the archive is missing or the revision has changed. Browser renderings include PDF tags. Human review of the spoken reading order, physical copies, and reader comprehension remains open.

## Reproduce the wider catalog

Build the candidate and serve its exact directory on a loopback port. Render into a new directory outside the site and source directories, using an existing verified export directory as the baseline for the eight short packets. To render only affected outputs, pass `--ids <comma-separated-export-IDs>`. Every remaining entry must be present in the baseline and match its recorded hash. The exporter checks page geometry, readable text, tagging and file sizes before writing the staged catalog. The 200 CE worksheet has two pages and a live print route.

```sh
ATLAS_URL=http://127.0.0.1:4174 ATLAS_BUILD_ROOT=dist \
  /Users/kevinmeier/.local/bin/agent-heavy-run -- npm run print:catalog -- \
  --from public/atlas/exports --out output/print-exports-new

npm run print:pack -- --exports output/print-exports-new \
  --archive output/chronos-print-revision.zip

npm run build:release -- --archive output/chronos-print-revision.zip \
  --out output/chronos-release/site
```

The archive records the exact corpus and catalog hashes and includes every PDF. The release build verifies the archive against the compiled corpus and installs it into a fresh site directory. `print-release-receipt.json` identifies the working source and JavaScript entry bundle. Browser QA generates its own renderings under the report directory and verifies that the released PDF and catalog hashes are identical afterward.

`python3 scripts/completion/review-downloads.py` renders every page and checks text bounds. It accepts `--ids` and `--report-dir` to preserve a baseline receipt while reviewing changed exports. The initial 130-file receipt rendered 1,881 pages with no text outside page bounds. The later four-file editorial batch has its own receipt. Rendering is not visual acceptance: record inspected contact sheets and full-size pages explicitly. Poppler bbox extraction crashes on the eight ReportLab packets in this environment; their bounds use pdfplumber, while every page still renders through Poppler.

`print-content-impact.mjs` compares all 122 browser print routes under old and new corpus inputs. The glossary/citation/spacing batch changed four routes; only those PDFs were regenerated. Each catalog row keeps its actual generation input hash, including unchanged PDFs. The eight short packets do not use the repaired claim or Canandaigua activity fields.
