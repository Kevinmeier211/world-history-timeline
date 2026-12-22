#!/usr/bin/env node
/* global Buffer, console, fetch, process */
/**
 * Acquire and process verified CC0 / Public-Domain museum plates for the
 * Chronos "History of Christmas" exhibition.
 *
 * - Extracts the 7 curated handoff originals from output/Christmas-Exhibition-Handoff.zip
 * - Fetches additional CC0 / PD plates directly from official museum APIs
 *   (Met Open Access, Cleveland Museum of Art Open Access, Smithsonian SAAM,
 *    Library of Congress, Walters CC0, Wellcome PD).
 * - Caches untouched originals in gitignored media-cache/christmas/
 * - Processes WebP display (<=1200px) and thumbnail (<=480px) derivatives into
 *   public/atlas/christmas/media/
 * - Emits scripts/redesign/content-christmas/media-manifest.json with SHA-256,
 *   natural/processed dimensions, exact API provenance URLs, and rights.
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '../..');
const CACHE_DIR = path.join(ROOT, 'media-cache', 'christmas');
const OUT_DIR = path.join(ROOT, 'public', 'atlas', 'christmas', 'media');
const MANIFEST_PATH = path.join(
  ROOT,
  'scripts',
  'redesign',
  'content-christmas',
  'media-manifest.json',
);
const HANDOFF_ZIP = path.join(ROOT, 'output', 'Christmas-Exhibition-Handoff.zip');

const UA = 'ChronosWorldHistoryAtlas/1.0 (local research build; non-commercial)';

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

async function fetchBuffer(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  const ct = res.headers.get('content-type') || '';
  if (!ct.startsWith('image/') && !ct.includes('octet-stream')) {
    throw new Error(`Unexpected content-type "${ct}" for ${url}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function resolveMet(objectId) {
  const data = await fetchJson(
    `https://collectionapi.metmuseum.org/public/collection/v1/objects/${objectId}`,
  );
  if (!data.isPublicDomain) {
    throw new Error(`Met object ${objectId} is NOT marked isPublicDomain: true`);
  }
  const url = data.primaryImage || data.primaryImageSmall;
  if (!url) throw new Error(`Met object ${objectId} has no primaryImage`);
  return {
    imageUrl: url,
    recordUrl:
      data.objectURL || `https://www.metmuseum.org/art/collection/search/${objectId}`,
    accession: data.accessionNumber || String(objectId),
    apiTitle: data.title,
    apiDate: data.objectDate,
    apiRights: 'Public Domain (The Met Open Access, CC0 1.0)',
  };
}

async function resolveCleveland(accession) {
  const data = await fetchJson(
    `https://openaccess-api.clevelandart.org/api/artworks/?q=${encodeURIComponent(accession)}`,
  );
  const item = (data.data || []).find((row) => row.accession_number === accession);
  if (!item) throw new Error(`Cleveland object ${accession} not found`);
  if (item.share_license_status !== 'CC0') {
    throw new Error(
      `Cleveland object ${accession} license is ${item.share_license_status}, not CC0`,
    );
  }
  const url = item.images?.web?.url || item.images?.print?.url;
  if (!url) throw new Error(`Cleveland object ${accession} has no web image URL`);
  return {
    imageUrl: url,
    recordUrl: item.url || `https://www.clevelandart.org/art/${accession}`,
    accession: item.accession_number,
    apiTitle: item.title,
    apiDate: item.creation_date,
    apiRights: 'CC0 1.0 Public Domain (Cleveland Museum of Art Open Access)',
  };
}

async function resolveLoc(itemId, preferredSegment = null) {
  const data = await fetchJson(`https://www.loc.gov/item/${itemId}/?fo=json`);
  const resources = data.resources || [];
  let imageUrl = null;
  for (const r of resources) {
    const files = r.files || [];
    for (const group of files) {
      const candidates = Array.isArray(group) ? group : [group];
      const match = candidates
        .filter((f) => f.url && /\.(jpg|jpeg|png)$/i.test(f.url))
        .filter((f) => !preferredSegment || f.url.includes(preferredSegment))
        .sort((a, b) => (b.width || 0) - (a.width || 0));
      if (match.length) {
        imageUrl = match[0].url;
        break;
      }
    }
    if (imageUrl) break;
  }
  if (!imageUrl && data.item?.image_url?.length) {
    imageUrl =
      data.item.image_url.find((u) => /\.jpg/i.test(u)) || data.item.image_url[0];
  }
  if (!imageUrl) throw new Error(`LoC item ${itemId} has no downloadable image URL`);
  return {
    imageUrl,
    recordUrl: `https://www.loc.gov/item/${itemId}/`,
    accession: `LCCN ${itemId}`,
    apiTitle: data.item?.title,
    apiDate: data.item?.date,
    apiRights: 'No known restrictions on publication (Library of Congress)',
  };
}

/** Ordered list of verified exhibition plates */
const PLATES = [
  // --- 7 pre-packaged originals from output/Christmas-Exhibition-Handoff.zip ---
  {
    id: 'ethiopian-gospels-w850',
    source: 'zip',
    zipEntry: 'assets/ethiopian-gospels-w850-f2v.jpg',
    recordUrl: 'https://art.thewalters.org/object/W.850.2V/',
    imageUrl:
      'https://www.thedigitalwalters.org/Data/WaltersManuscripts/W850/data/W.850/sap/W850_000006_sap.jpg',
    accession: 'Walters W.850, fol. 2v',
    apiRights: 'CC0 1.0 Public Domain (The Walters Art Museum)',
  },
  {
    id: 'toros-roslin-w539',
    source: 'zip',
    zipEntry: 'assets/toros-roslin-gospels-w539-f208v.jpg',
    recordUrl: 'https://art.thewalters.org/object/W.539.208V/',
    imageUrl:
      'https://www.thedigitalwalters.org/Data/WaltersManuscripts/W539/data/W.539/sap/W539_000422_sap.jpg',
    accession: 'Walters W.539, fol. 208v',
    apiRights: 'CC0 1.0 Public Domain (The Walters Art Museum)',
  },
  {
    id: 'byzantine-flask-1984-196',
    source: 'zip',
    zipEntry: 'assets/byzantine-adoration-flask-1984-196.jpg',
    recordUrl: 'https://www.metmuseum.org/art/collection/search/466113',
    imageUrl: 'https://images.metmuseum.org/CRDImages/md/original/DT7724.jpg',
    accession: 'Met 1984.196',
    apiRights: 'Public Domain (The Met Open Access, CC0 1.0)',
  },
  {
    id: 'jan-steen-sk-a-385',
    source: 'zip',
    zipEntry: 'assets/jan-steen-feast-of-st-nicholas-sk-a-385.jpg',
    recordUrl: 'https://www.rijksmuseum.nl/en/collection/SK-A-385',
    imageUrl: 'https://iiif.micr.io/WZzyz/full/1600,/0/default.jpg',
    accession: 'Rijksmuseum SK-A-385',
    apiRights: 'Public Domain (Rijksmuseum, Amsterdam)',
  },
  {
    id: 'los-reyes-magos-caban',
    source: 'zip',
    zipEntry: 'assets/los-reyes-magos-caban-1996-91-31.jpg',
    recordUrl: 'https://americanart.si.edu/artwork/los-reyes-magos-35463',
    imageUrl: 'https://ids.si.edu/ids/deliveryService?id=SAAM-1996.91.31_2&max=2000',
    accession: 'SAAM 1996.91.31',
    apiRights: 'Public Domain / Unrestricted (Smithsonian American Art Museum)',
  },
  {
    id: 'posada-posadas-recto',
    source: 'zip',
    zipEntry: 'assets/los-suenos-de-las-posadas-1903-recto.jpg',
    recordUrl: 'https://www.loc.gov/item/99615890/',
    imageUrl:
      'https://tile.loc.gov/storage-services/service/pnp/ppmsc/04500/04532v.jpg',
    accession: 'LCCN 99615890 (recto)',
    apiRights: 'No known US restrictions on publication (Library of Congress)',
  },
  {
    id: 'apollo-8-earthrise',
    source: 'zip',
    zipEntry: 'assets/apollo-8-earthrise-1968.jpg',
    recordUrl: 'https://science.nasa.gov/resource/image-earthrise/',
    imageUrl:
      'https://assets.science.nasa.gov/content/dam/science/esd/climate/2023/12/Earthrise-August2013_1000x1000-1.jpg',
    accession: 'NASA AS08-14-2383',
    apiRights: 'Public Domain (NASA / Bill Anders)',
  },

  // --- Official Open-Access API Fetches ---
  { id: 'sassetta-journey-magi', source: 'met', metId: 437611 },
  { id: 'bartolo-adoration-shepherds', source: 'met', metId: 470600 },
  { id: 'roman-lamp-terracotta', source: 'met', metId: 254502 },
  { id: 'armenian-gospels-1434', source: 'met', metId: 478665 },
  { id: 'ethiopian-gospels-met', source: 'met', metId: 317618 },
  { id: 'enamel-shepherds-1165', source: 'met', metId: 464404 },
  { id: 'bicci-st-nicholas-dowries', source: 'met', metId: 435668 },
  { id: 'mughal-adoration-magi', source: 'cleveland', accession: '2005.145.36.b' },
  { id: 'manohar-madonna-child', source: 'met', metId: 452104 },
  { id: 'guatemala-nativity-mary', source: 'met', metId: 204267 },
  { id: 'neapolitan-creche-angel', source: 'met', metId: 204106 },
  {
    id: 'posada-posadas-verso',
    source: 'loc',
    locId: '99615890',
    preferredSegment: '04533',
  },
  { id: 'iln-windsor-tree-1848', source: 'loc', locId: '96522234' },
  { id: 'homer-christmas-tree-1858', source: 'met', metId: 393185 },
  { id: 'nast-santa-camp-1863', source: 'met', metId: 429261 },
  { id: 'nast-christmas-eve-1863', source: 'met', metId: 427526 },
  { id: 'vedder-prang-card-1881', source: 'met', metId: 835010 },
  { id: 'loc-ww1-christmas-1914', source: 'loc', locId: '2014698374' },
  { id: 'loc-iowa-christmas-1936', source: 'loc', locId: '2017763425' },
  { id: 'homer-camp-boxes-1862', source: 'met', metId: 392179 },
  { id: 'rowlandson-twelfth-night-1811', source: 'met', metId: 787875 },
  { id: 'bosch-adoration-magi-1475', source: 'met', metId: 435724 },
  {
    id: 'saam-weir-st-nicholas',
    source: 'direct',
    imageUrl: 'https://ids.si.edu/ids/deliveryService?id=SAAM-1977.51_1&max=1600',
    recordUrl: 'https://americanart.si.edu/artwork/st-nicholas-27401',
    accession: 'SAAM 1977.51',
    apiRights: 'CC0 1.0 Public Domain (Smithsonian American Art Museum)',
  },
  {
    id: 'godeys-christmas-tree-1850',
    source: 'direct',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/8/82/The_Christmas_Tree_-_Godey%27s_Lady%27s_Book%2C_December_1850.jpg',
    recordUrl:
      'https://commons.wikimedia.org/wiki/File:The_Christmas_Tree_-_Godey%27s_Lady%27s_Book,_December_1850.jpg',
    accession: "Godey's Lady's Book, Dec 1850",
    apiRights: 'Public Domain (Published 1850, Philadelphia)',
  },
  {
    id: 'wellcome-father-christmas-1851',
    source: 'direct',
    imageUrl:
      'https://iiif.wellcomecollection.org/image/V0040156/full/1200,/0/default.jpg',
    recordUrl: 'https://wellcomecollection.org/works/tjxct8qd',
    accession: 'Wellcome 32641i (V0040156)',
    apiRights: 'Public Domain Mark (Wellcome Collection)',
  },
  {
    id: 'belisario-jonkonnu-1837',
    source: 'direct',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/2c/Band_of_the_Jaw-Bone_John-Canoe_%28BM_2006%2C0929.49%29.jpg',
    recordUrl: 'https://collections.britishart.yale.edu/catalog/orbis:4515511',
    accession: 'British Museum 2006,0929.49 (after Belisario 1837–38)',
    apiRights: 'Public Domain (Published 1837–38, Kingston, Jamaica)',
  },
  {
    id: 'leech-fezziwig-1843',
    source: 'direct',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/ae/Mr_Fezziwig%27s_Ball_-_A_Christmas_Carol_%281843%29%2C_frontispiece_-_BL.jpg',
    recordUrl:
      'https://www.britishlibrary.cn/en/works/charles-dickenss-christmas-carol/',
    accession: 'British Library (First Edition, Dec 1843)',
    apiRights: 'CC0 1.0 Public Domain (British Library)',
  },
];

async function main() {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });

  const results = [];
  const failures = [];

  for (const plate of PLATES) {
    try {
      const cacheFile = path.join(CACHE_DIR, `${plate.id}.bin`);
      let meta = {
        recordUrl: plate.recordUrl || '',
        imageUrl: plate.imageUrl || '',
        accession: plate.accession || '',
        apiRights: plate.apiRights || '',
      };

      let rawBuf;
      if (plate.source === 'zip') {
        rawBuf = execFileSync('unzip', ['-p', HANDOFF_ZIP, plate.zipEntry], {
          maxBuffer: 25 * 1024 * 1024,
        });
        await fs.writeFile(cacheFile, rawBuf);
      } else {
        if (plate.source === 'met') {
          meta = await resolveMet(plate.metId);
        } else if (plate.source === 'cleveland') {
          meta = await resolveCleveland(plate.accession);
        } else if (plate.source === 'loc') {
          meta = await resolveLoc(plate.locId, plate.preferredSegment);
        }

        try {
          rawBuf = await fs.readFile(cacheFile);
        } catch {
          rawBuf = await fetchBuffer(meta.imageUrl);
          await fs.writeFile(cacheFile, rawBuf);
        }
      }

      const sha256 = crypto.createHash('sha256').update(rawBuf).digest('hex');
      const fullPath = path.join(OUT_DIR, `${plate.id}.webp`);
      const thumbPath = path.join(OUT_DIR, `${plate.id}-thumb.webp`);

      const fullInfo = await sharp(rawBuf)
        .rotate()
        .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 84 })
        .toFile(fullPath);

      const thumbInfo = await sharp(rawBuf)
        .rotate()
        .resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(thumbPath);

      results.push({
        id: plate.id,
        image: `/atlas/christmas/media/${plate.id}.webp`,
        thumbnail: `/atlas/christmas/media/${plate.id}-thumb.webp`,
        width: fullInfo.width,
        height: fullInfo.height,
        thumbWidth: thumbInfo.width,
        thumbHeight: thumbInfo.height,
        bytes: fullInfo.size,
        thumbBytes: thumbInfo.size,
        sourceSha256: sha256,
        recordUrl: meta.recordUrl,
        sourceImage: meta.imageUrl,
        accession: meta.accession,
        rights: meta.apiRights,
      });
      console.log(
        `OK   ${plate.id.padEnd(28)} ${fullInfo.width}x${fullInfo.height} (${Math.round(fullInfo.size / 1024)} KB)`,
      );
    } catch (err) {
      failures.push({ id: plate.id, error: String(err.message || err) });
      console.warn(`FAIL ${plate.id.padEnd(28)} ${err.message || err}`);
    }
  }

  await fs.writeFile(
    MANIFEST_PATH,
    `${JSON.stringify({ generatedOn: '2026-11-22', count: results.length, items: results, failures }, null, 2)}\n`,
  );
  console.log(
    `\nProcessed ${results.length}/${PLATES.length} plates (${failures.length} failed).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
