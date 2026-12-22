import { useState } from 'react';
import { asset } from '../data';
import type { Source } from '../model';
import type {
  ChristmasPlate,
  GiftLineageNode,
  PictureStripItem,
} from '../christmas-model';
import { ChristmasCitations, EvidenceBadge } from './EvidenceBadge';
import { ExhibitionPlate } from './ExhibitionPlate';

export function GospelComparisonAndStrip({
  strip,
  plateById,
  sources,
}: {
  strip: PictureStripItem[];
  plateById: Map<string, ChristmasPlate>;
  sources: Source[];
}) {
  const [gospelTab, setGospelTab] = useState<'both' | 'matthew' | 'luke'>('both');
  const [activeStripId, setActiveStripId] = useState(strip[0]?.id ?? '');
  const reyes = plateById.get('los-reyes-magos-caban');
  const activeStep = strip.find((item) => item.id === activeStripId) ?? strip[0];
  const activePlate = activeStep?.mediaId
    ? plateById.get(activeStep.mediaId)
    : undefined;

  return (
    <div className="xmas-stack">
      <div className="xmas-interactive-card" aria-label="Compare Matthew 2 and Luke 2">
        <div className="xmas-row-head">
          <div>
            <p className="xmas-eyebrow">Read the two texts beside the objects</p>
            <h4>What the Gospels say—and what they leave open</h4>
          </div>
          <div
            className="xmas-tab-row"
            role="tablist"
            aria-label="Gospel passage filter"
          >
            {(
              [
                ['both', 'Side by side'],
                ['matthew', 'Read Matthew 2'],
                ['luke', 'Read Luke 2'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={gospelTab === id}
                onClick={() => setGospelTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="xmas-gospel-grid">
          {(gospelTab === 'both' || gospelTab === 'matthew') && (
            <article className="xmas-gospel-box">
              <p className="xmas-eyebrow">Matthew 2:1–12</p>
              <h5>Visitors follow a star</h5>
              <p>
                Magi from the east see a rising star, ask King Herod in Jerusalem where
                the newborn king of the Jews is, and enter a <strong>house</strong> in
                Bethlehem. They open three kinds of gifts—gold, frankincense, and myrrh.
              </p>
              <ul>
                <li>Number of Magi: unspecified</li>
                <li>Names, crowns, horses: absent</li>
                <li>Shepherds, manger, ox &amp; ass: absent</li>
              </ul>
            </article>
          )}
          {(gospelTab === 'both' || gospelTab === 'luke') && (
            <article className="xmas-gospel-box">
              <p className="xmas-eyebrow">Luke 2:1–20</p>
              <h5>Shepherds go to see</h5>
              <p>
                Mary and Joseph travel from Nazareth to Bethlehem during a Roman census.
                Shepherds keeping night watch in the fields hear an angel and find the
                swaddled infant lying in a <strong>manger</strong>.
              </p>
              <ul>
                <li>Star and Magi from the east: absent</li>
                <li>Ox and ass: absent (later drawn from Isaiah 1:3)</li>
                <li>Calendar day or month: unspecified in both Gospels</li>
              </ul>
            </article>
          )}
        </div>

        {reyes && (
          <div className="xmas-return-object">
            <div className="xmas-return-copy">
              <p className="xmas-eyebrow">Return object · Puerto Rico · c. 1875–1900</p>
              <h5>Three riders on horseback</h5>
              <p>
                Nearly nineteen centuries after Matthew wrote, Puerto Rican carvers
                (Caban group) chose three crowned figures mounted on horses for January
                6 gift-giving. Look closely: which decisions belong to the carvers
                rather than the Gospel text?
              </p>
            </div>
            <ExhibitionPlate plate={reyes} sources={sources} compact />
          </div>
        )}
      </div>

      <div
        className="xmas-interactive-card"
        aria-label="Watch the Nativity picture change"
      >
        <p className="xmas-eyebrow">Iconography over 1,500 years</p>
        <h4>Watch the picture change</h4>
        <div
          className="xmas-strip-nav"
          role="tablist"
          aria-label="Chronological stages of Nativity art"
        >
          {strip.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={activeStep?.id === item.id}
              onClick={() => setActiveStripId(item.id)}
            >
              <span className="xmas-strip-step">
                {idx + 1}. {item.eraLabel}
              </span>
              <strong>{item.whatChanged}</strong>
            </button>
          ))}
        </div>

        {activeStep && (
          <div className="xmas-strip-stage">
            <div className="xmas-strip-visual">
              {activePlate ? (
                <ExhibitionPlate plate={activePlate} sources={sources} compact />
              ) : (
                <div
                  className="xmas-pictogram-plate"
                  role="img"
                  aria-label="Line diagram of a fourth-century Roman sarcophagus carving showing an ox, an ass, and a swaddled infant in a woven crib"
                >
                  <svg viewBox="0 0 240 160" className="xmas-pictogram-svg">
                    <rect x="16" y="20" width="208" height="120" rx="4" />
                    <path d="M88 106 L152 106 L144 126 L96 126 Z" />
                    <ellipse cx="120" cy="98" rx="22" ry="9" />
                    <path d="M52 96 C52 72 74 68 86 84" />
                    <path d="M188 96 C188 72 166 68 154 84" />
                    <circle cx="72" cy="78" r="2.5" />
                    <circle cx="168" cy="78" r="2.5" />
                    <text x="120" y="48" textAnchor="middle">
                      4th-c. Sarcophagus Motif
                    </text>
                    <text x="120" y="136" textAnchor="middle">
                      Ox · Crib · Ass (Isaiah 1:3)
                    </text>
                  </svg>
                  <p className="xmas-plate-meta">
                    Authored line diagram (no CC0 institutional Vatican sarcophagus scan
                    available).
                  </p>
                </div>
              )}
            </div>
            <div className="xmas-strip-copy">
              <div className="xmas-row-head">
                <h5>
                  {activeStep.eraLabel} · {activeStep.title}
                </h5>
                <EvidenceBadge grade={activeStep.grade} compact />
              </div>
              <p className="xmas-strip-change">
                <strong>What changed:</strong> {activeStep.whatChanged}
              </p>
              <p>{activeStep.detail}</p>
              <ChristmasCitations citations={activeStep.citations} sources={sources} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function PosadaBroadsideFlip({
  plateById,
  sources,
}: {
  plateById: Map<string, ChristmasPlate>;
  sources: Source[];
}) {
  const [side, setSide] = useState<'recto' | 'verso'>('recto');
  const recto = plateById.get('posada-posadas-recto');
  const verso = plateById.get('posada-posadas-verso');
  const active = side === 'recto' ? recto : verso;

  return (
    <div
      className="xmas-interactive-card xmas-broadside-card"
      aria-label="1903 Mexico City broadside viewer"
    >
      <div className="xmas-row-head">
        <div>
          <p className="xmas-eyebrow">
            Mexico City · 1903 · Library of Congress LCCN 99615890
          </p>
          <h4>Turn over Posada’s pink posadas sheet</h4>
        </div>
        <div className="xmas-tab-row" role="tablist" aria-label="Broadside side">
          <button
            type="button"
            role="tab"
            aria-selected={side === 'recto'}
            onClick={() => setSide('recto')}
          >
            Front (Songs &amp; litany)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={side === 'verso'}
            onClick={() => setSide('verso')}
          >
            Back (Street procession)
          </button>
        </div>
      </div>

      {active && (
        <div className="xmas-broadside-layout">
          <ExhibitionPlate
            plate={active}
            sources={sources}
            deprioritized={side === 'verso'}
          />
          <div className="xmas-broadside-notes">
            <h5>
              {side === 'recto'
                ? 'Side 1 · Words for asking shelter'
                : 'Side 2 · Carrying the crèche through the street'}
            </h5>
            <p>
              {side === 'recto'
                ? 'Printed on inexpensive pink newsprint by Antonio Vanegas Arroyo, the front gathers litanies, verses for asking lodging (pedir posada), and Christmas lyrics even adapted to the Mexican national anthem.'
                : 'Flipping the penny sheet over reveals José Guadalupe Posada’s relief print of neighbors carrying a lighted Nativity litter from door to door—giving dated 1903 visual proof of neighborhood street ritual.'}
            </p>
            <p className="xmas-scope-note">
              <strong>Two-date reminder:</strong> Mexico’s INAH attributes the beginning
              of Acolman’s December 16–24 <em>misas de aguinaldo</em> to 1587, while the
              street performance details on this sheet document Mexico City in 1903.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function LaborComparisonPanel({ sources }: { sources: Source[] }) {
  return (
    <div
      className="xmas-interactive-card"
      aria-label="Compare Victorian print charity with Harriet Jacobs's 1861 account"
    >
      <p className="xmas-eyebrow">
        Whose work reaches the page? · Two 19th-century sources
      </p>
      <h4>1843 London card triptych vs. 1861 North Carolina testimony</h4>

      <div className="xmas-triptych-block">
        <p>
          <strong>London, December 1843:</strong> Henry Cole commissioned painter John
          Callcott Horsley to design the first commercial Christmas card (1,000 copies
          at one shilling). Its three panels framed holiday celebration inside explicit
          Victorian ideals of charity:
        </p>
        <div
          className="xmas-triptych-diagram"
          role="img"
          aria-label="Three-panel diagram of Horsley's 1843 card: Feeding the hungry on the left, A family raising a toast in the center, Clothing the naked on the right"
        >
          <div className="xmas-triptych-wing">
            <span>Side panel</span>
            <strong>Feeding the hungry</strong>
          </div>
          <div className="xmas-triptych-center">
            <span>Center panel</span>
            <strong>The family toast</strong>
          </div>
          <div className="xmas-triptych-wing">
            <span>Side panel</span>
            <strong>Clothing the naked</strong>
          </div>
        </div>
      </div>

      <div className="xmas-testimony-grid">
        <article className="xmas-testimony-card">
          <p className="xmas-eyebrow">North Carolina · Published in Boston, 1861</p>
          <h5>Harriet Jacobs: sewing in hiding</h5>
          <p>
            Concealed for years in a cramped attic garret to escape enslavement, Jacobs
            secretly sewed clothes and made playthings for her children. When her young
            son credited “Santa Claus,” she watched through a tiny hole and longed to
            tell him whose hands had stitched the gifts—while dreading January 1 “hiring
            day,” when enslaved families were separated for the coming year.
          </p>
        </article>
        <article className="xmas-testimony-card">
          <p className="xmas-eyebrow">Maryland · Published in 1845</p>
          <h5>Frederick Douglass: the holiday “safety-valve”</h5>
          <p>
            In Chapter X of his 1845 <em>Narrative</em>, Douglass argued that enslavers
            granted six days between Christmas and New Year not out of mercy, but as
            “safety-valves” designed to drain off resistance and make enslaved workers
            return subdued to plantation labor—showing why one calendar week could mean
            opposite things in the same century.
          </p>
        </article>
      </div>

      <ChristmasCitations
        citations={[
          { source: 'xmas-vam-card-1843', locator: 'V&A MSL.3293-1987' },
          { source: 'xmas-jacobs-1861', locator: 'ch. III & XXII, pp. 179–180' },
          { source: 'xmas-douglass-1845', locator: 'Narrative, ch. X' },
        ]}
        sources={sources}
      />
    </div>
  );
}

const WINDSOR_EDITS = [
  {
    id: 'crown',
    x: 37,
    y: 47,
    title: 'Victoria’s tiara erased',
    note: 'Godey’s engraver stripped the royal diadem from Queen Victoria’s hair so she read as an everyday American mother.',
  },
  {
    id: 'sash',
    x: 61,
    y: 52,
    title: 'Albert’s Garter sash removed',
    note: 'Prince Albert’s ceremonial sash and court insignia were planed off the woodblock.',
  },
  {
    id: 'moustache',
    x: 61,
    y: 44,
    title: 'Albert’s moustache shaved',
    note: 'The 1850 Philadelphia reprint even removed Albert’s royal moustache to match mid-century American fashions.',
  },
  {
    id: 'title',
    x: 50,
    y: 91,
    title: 'Recaptioned for US parlors',
    note: 'Renamed simply “The Christmas-Tree,” turning a German-British royal scene into a domestic American blueprint.',
  },
];

export function TreeEditAndLineagePanel({
  lineages,
  plateById,
  sources,
}: {
  lineages: GiftLineageNode[];
  plateById: Map<string, ChristmasPlate>;
  sources: Source[];
}) {
  const [viewMode, setViewMode] = useState<'compare' | 'edits' | '1848' | '1850'>(
    'compare',
  );
  const [revealPercent, setRevealPercent] = useState(50);
  const [activeBranch, setActiveBranch] = useState<string>('all');

  const windsor = plateById.get('iln-windsor-tree-1848');
  const godeys = plateById.get('godeys-christmas-tree-1850');
  const wellcome = plateById.get('wellcome-father-christmas-1851');

  const branches = [
    {
      id: 'nicholas',
      shortLabel: 'Nicholas / Santa',
      title: 'St. Nicholas → Sinterklaas → Nast’s Santa',
    },
    {
      id: 'christkind',
      shortLabel: 'Christkind',
      title: 'Luther’s Christkind → Kriss Kringle',
    },
    {
      id: 'father-christmas',
      shortLabel: 'Father Christmas',
      title: 'English Old Father Christmas',
    },
    {
      id: 'parallel',
      shortLabel: 'Three Kings & Ded Moroz',
      title: 'Separate traditions (Reyes Magos · Ded Moroz)',
    },
  ];

  return (
    <div className="xmas-stack">
      <div
        className="xmas-interactive-card"
        aria-label="1848 Windsor engraving compared with 1850 Godey's Lady's Book reprint"
      >
        <div className="xmas-row-head">
          <div>
            <p className="xmas-eyebrow">
              How an image was edited to cross the Atlantic
            </p>
            <h4>1848 London royal print ↔ 1850 Philadelphia Godey’s reprint</h4>
          </div>
          <div
            className="xmas-tab-row"
            role="tablist"
            aria-label="Tree print comparison mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'compare'}
              onClick={() => setViewMode('compare')}
            >
              1848 ↔ 1850 Compare
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'edits'}
              onClick={() => setViewMode('edits')}
            >
              4 Removed Details
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === '1848'}
              onClick={() => setViewMode('1848')}
            >
              1848 London
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === '1850'}
              onClick={() => setViewMode('1850')}
            >
              1850 Philadelphia
            </button>
          </div>
        </div>

        {viewMode === 'compare' && windsor && godeys ? (
          <div className="xmas-compare-slider-wrap">
            <label htmlFor="xmas-tree-slider" className="xmas-slider-label">
              Focus balance: 1848 Windsor Castle vs. 1850 Godey’s Lady’s Book (
              {revealPercent}%)
            </label>
            <input
              id="xmas-tree-slider"
              type="range"
              min={0}
              max={100}
              value={revealPercent}
              onChange={(event) => setRevealPercent(Number(event.target.value))}
            />
            <div className="xmas-compare-pair">
              <figure>
                <img
                  src={asset(windsor.image)}
                  width={windsor.width}
                  height={windsor.height}
                  alt={windsor.alt}
                  loading="lazy"
                  style={{ opacity: 0.45 + ((100 - revealPercent) / 100) * 0.55 }}
                />
                <figcaption>
                  <strong>December 1848 · Illustrated London News</strong> — Queen
                  Victoria wears her tiara; Prince Albert wears his sash and moustache.
                </figcaption>
              </figure>
              <figure>
                <img
                  src={asset(godeys.image)}
                  width={godeys.width}
                  height={godeys.height}
                  alt={godeys.alt}
                  loading="lazy"
                  style={{ opacity: 0.45 + (revealPercent / 100) * 0.55 }}
                />
                <figcaption>
                  <strong>December 1850 · Godey’s Lady’s Book (Philadelphia)</strong> —
                  Tiara, royal sash, and moustache erased for American parlors.
                </figcaption>
              </figure>
            </div>
          </div>
        ) : viewMode === '1850' && godeys ? (
          <ExhibitionPlate plate={godeys} sources={sources} />
        ) : windsor ? (
          <div className="xmas-windsor-stage">
            <div className="xmas-windsor-frame">
              <img
                src={asset(windsor.image)}
                width={windsor.width}
                height={windsor.height}
                alt={windsor.alt}
                loading="lazy"
              />
              {viewMode === 'edits' &&
                WINDSOR_EDITS.map((edit, idx) => (
                  <span
                    key={edit.id}
                    className="xmas-edit-pin"
                    style={{ left: `${edit.x}%`, top: `${edit.y}%` }}
                    aria-hidden="true"
                  >
                    {idx + 1}
                  </span>
                ))}
            </div>
            <ol className="xmas-edit-list">
              {WINDSOR_EDITS.map((edit) => (
                <li key={edit.id}>
                  <strong>{edit.title}:</strong> {edit.note}
                </li>
              ))}
            </ol>
          </div>
        ) : null}
        <ChristmasCitations
          citations={[
            {
              source: 'xmas-loc-iln-1848',
              locator: 'Illustrated London News, Dec 1848',
            },
            { source: 'xmas-godeys-1850', locator: "Godey's Lady's Book, Dec 1850" },
          ]}
          sources={sources}
        />
      </div>

      {wellcome && (
        <div className="xmas-interactive-card">
          <p className="xmas-eyebrow">
            1851 · Why Old Father Christmas was not Santa Claus
          </p>
          <h4>Adult feasting and punch bowls in mid-Victorian Britain</h4>
          <ExhibitionPlate plate={wellcome} sources={sources} compact />
        </div>
      )}

      <div
        className="xmas-interactive-card"
        aria-label="Unmerged gift-bringer family tree"
      >
        <div className="xmas-row-head">
          <div>
            <p className="xmas-eyebrow">
              Genealogy of winter gift-bringers · 300–1935 CE
            </p>
            <h4>Separate origins, late mergers—and where evidence stops</h4>
          </div>
          <div className="xmas-lineage-filters">
            <button
              type="button"
              aria-pressed={activeBranch === 'all'}
              onClick={() => setActiveBranch('all')}
            >
              All branches
            </button>
            {branches.map((branch) => (
              <button
                key={branch.id}
                type="button"
                aria-pressed={activeBranch === branch.id}
                onClick={() => setActiveBranch(branch.id)}
              >
                {branch.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="xmas-lineage-columns">
          {branches.map((branch) => {
            const nodes = lineages.filter((n) => n.branch === branch.id);
            const dimmed = activeBranch !== 'all' && activeBranch !== branch.id;
            return (
              <section
                key={branch.id}
                className={`xmas-lineage-col xmas-lineage-col--${branch.id}${dimmed ? ' is-dimmed' : ''}`}
              >
                <h5>{branch.title}</h5>
                <ol className="xmas-lineage-nodes">
                  {nodes.map((node) => (
                    <li key={node.id} className="xmas-lineage-node">
                      <div className="xmas-row-head">
                        <span className="xmas-lineage-year">{node.yearLabel}</span>
                        <EvidenceBadge grade={node.grade} compact />
                      </div>
                      <strong>{node.title}</strong>
                      <p className="xmas-plate-meta">{node.place}</p>
                      <p>{node.summary}</p>
                      {node.connectionNote && (
                        <p className="xmas-lineage-link-note">
                          ↳ {node.connectionNote}
                        </p>
                      )}
                      {node.dashedFrom && (
                        <p className="xmas-lineage-dashed">┄ {node.dashedFrom}</p>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </div>
        <ChristmasCitations
          citations={lineages.flatMap((node) => node.citations)}
          sources={sources}
        />
      </div>
    </div>
  );
}

const ROTOR_PATTERNS = [
  {
    name: 'Step 1 · Center Star Ignition',
    circuits: 'Inner five-pointed star lit; outer diamond and border circuits dark.',
    activeInner: true,
    activeMid: false,
    activeOuter: false,
  },
  {
    name: 'Step 2 · Inner Petal Ring',
    circuits:
      'Rotor drum engages the ten turquoise-and-gold diamond petals around the star.',
    activeInner: true,
    activeMid: true,
    activeOuter: false,
  },
  {
    name: 'Step 3 · Outer Chevron Corona',
    circuits:
      'Outer ring of twelve warm lanterns illuminates while the center pulses back.',
    activeInner: false,
    activeMid: true,
    activeOuter: true,
  },
  {
    name: 'Step 4 · Full Pampanga Harmony',
    circuits:
      'All three hand-wired circuits glow together as operators turn the cylinder in time with music.',
    activeInner: true,
    activeMid: true,
    activeOuter: true,
  },
];

export function TruceAndParolPanel({ sources }: { sources: Source[] }) {
  const [rotorStep, setRotorStep] = useState(0);
  const pattern = ROTOR_PATTERNS[rotorStep]!;

  return (
    <div className="xmas-stack">
      <div
        className="xmas-interactive-card"
        aria-label="Three listening distances and 1914 truce diaries"
      >
        <p className="xmas-eyebrow">How far could a Christmas voice travel?</p>
        <h4>Three listening distances: 1818 · 1914 · 1968</h4>
        <div className="xmas-distances-grid">
          <article className="xmas-distance-card">
            <p className="xmas-eyebrow">1 · Across one church · 1818</p>
            <h5>Oberndorf, Austria</h5>
            <p>
              Joseph Mohr (words, 1816) and Franz Xaver Gruber (music, 1818) sang{' '}
              <em>Stille Nacht</em> with guitar on Christmas Eve—heard only by the
              congregation gathered inside St. Nicholas Church.
            </p>
          </article>
          <article className="xmas-distance-card">
            <p className="xmas-eyebrow">2 · Across No Man’s Land · Dec 1914</p>
            <h5>Localized Western Front diaries</h5>
            <p>
              <strong>Rifleman William Eve (25 Dec 1914):</strong> recorded greeting
              German soldiers between trenches and kicking a ball.{' '}
              <strong>Lt.-Col. Schoolbred (31 Dec 1914):</strong> described a brief
              local pause to bury the dead. Documented along parts of the front while
              fighting continued elsewhere.
            </p>
          </article>
          <article className="xmas-distance-card">
            <p className="xmas-eyebrow">3 · From lunar orbit · 24 Dec 1968</p>
            <h5>Apollo 8 television telecast</h5>
            <p>
              Frank Borman, Jim Lovell, and Bill Anders read Genesis 1:1–10 over live
              television from 380,000 kilometers away, the same day Anders captured the
              still photograph <em>Earthrise</em>.
            </p>
          </article>
        </div>
        <ChristmasCitations
          citations={[
            { source: 'xmas-stille-nacht-1818', locator: 'Oberndorf, 24 Dec 1818' },
            { source: 'xmas-nam-truce-1914', locator: 'Eve & Schoolbred diaries' },
            { source: 'xmas-nasa-earthrise', locator: 'NASA AS08-14-2383' },
          ]}
          sources={sources}
        />
      </div>

      <div
        className="xmas-indigo-stage xmas-parol-stage"
        aria-label="San Fernando Pampanga Parol rotor light study"
      >
        <div className="xmas-parol-copy">
          <p className="xmas-eyebrow xmas-eyebrow--indigo">
            San Fernando, Pampanga · 1980s &amp; Living Tradition
          </p>
          <h4>Who turns on the stars?</h4>
          <p className="xmas-indigo-copy">
            Edwin “Potpot” David built giant <em>parol</em> star lanterns in the 1980s.
            In 2024 Philippine Information Agency reporting, his son Edmar and sister
            Angelica—a rotor maker—explain how hand-turned metal contact cylinders
            switch thousands of bulbs in rhythm with music.
          </p>
          <p className="xmas-rotor-status" aria-live="polite">
            <strong>{pattern.name}:</strong> {pattern.circuits}
          </p>
          <div className="xmas-rotor-controls">
            <button
              type="button"
              className="xmas-btn-indigo"
              onClick={() => setRotorStep((s) => (s + 1) % ROTOR_PATTERNS.length)}
            >
              Turn rotor one step →
            </button>
            <span className="xmas-rotor-counter">
              Pattern {rotorStep + 1} of {ROTOR_PATTERNS.length} (manual step; no
              flashing)
            </span>
          </div>
          <p className="xmas-indigo-footnote">
            Original Chronos light-pattern study after Pampanga giant lantern geometry.
          </p>
        </div>

        <svg
          viewBox="0 0 260 260"
          className="xmas-parol-svg"
          role="img"
          aria-label={`Geometric Kapampangan parol star lantern showing ${pattern.name}: ${pattern.circuits}`}
        >
          <circle cx="130" cy="130" r="118" className="xmas-parol-rim" />
          <circle cx="130" cy="130" r="90" className="xmas-parol-ring-inner" />

          {/* Outer 12 chevron lights */}
          {Array.from({ length: 12 }).map((_, i) => {
            const deg = i * 30;
            return (
              <g key={deg} transform={`rotate(${deg} 130 130)`}>
                <polygon
                  points="130,18 140,34 130,44 120,34"
                  className={
                    pattern.activeOuter
                      ? i % 2 === 0
                        ? 'xmas-lamp-amber'
                        : 'xmas-lamp-teal'
                      : 'xmas-lamp-dim'
                  }
                />
              </g>
            );
          })}

          {/* Middle 10 diamond petals */}
          {Array.from({ length: 10 }).map((_, i) => {
            const deg = i * 36 + 18;
            return (
              <g key={deg} transform={`rotate(${deg} 130 130)`}>
                <polygon
                  points="130,54 138,70 130,84 122,70"
                  className={pattern.activeMid ? 'xmas-lamp-teal' : 'xmas-lamp-dim'}
                />
              </g>
            );
          })}

          {/* Central 5-point star */}
          <polygon
            points="130,72 144,108 182,110 152,134 162,172 130,150 98,172 108,134 78,110 116,108"
            className={pattern.activeInner ? 'xmas-lamp-coral' : 'xmas-lamp-dim'}
          />
          <polygon
            points="130,94 138,116 160,118 142,132 148,154 130,141 112,154 118,132 100,118 122,116"
            className={pattern.activeInner ? 'xmas-lamp-cream' : 'xmas-lamp-dim'}
          />
        </svg>
      </div>
    </div>
  );
}
