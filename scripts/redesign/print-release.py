"""Pack, verify and install the exact printable files for a Chronos corpus."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from zipfile import BadZipFile, ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[2]
CORPUS = ROOT / 'public/atlas/corpus.json'
COLLECTIONS = {
    'world-overview', 'world-overview-notes', 'chapter-spreads',
    'family-explorations', 'lesson-200',
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def required_ids(corpus):
    return {
        *COLLECTIONS,
        *(f"reader-{row['id']}" for row in corpus['subjects']),
        *(f"family-{row['id']}" for row in corpus['journeys']),
        *(f"chapter-{row['id']}" for row in corpus['packs']),
        *(f"short-{row['id']}" for row in corpus['packs']),
        *(f"regional-{row['chapter']}" for row in corpus.get('orientations', [])),
    }


def read_catalog(catalog_bytes, corpus_bytes):
    catalog = json.loads(catalog_bytes)
    corpus_sha = digest(corpus_bytes)
    if catalog['corpusSHA256'] != corpus_sha:
        raise ValueError(
            f"Inventory describes corpus {catalog['corpusSHA256']}, "
            f"but this build contains {corpus_sha}."
        )
    rows = {}
    for row in catalog['files']:
        key = row['id']
        if (
            not re.fullmatch(r'[a-zA-Z0-9-]+', key)
            or key in rows
            or row['path'] != f'/atlas/exports/{key}.pdf'
            or type(row['pages']) is not int
            or row['pages'] <= 0
            or type(row['bytes']) is not int
            or row['bytes'] < 8
            or not re.fullmatch(r'[a-f0-9]{64}', row['sha256'])
        ):
            raise ValueError(f'Invalid or duplicate catalog row {key!r}.')
        rows[key] = row
    expected = required_ids(json.loads(corpus_bytes))
    missing = expected - rows.keys()
    extra = rows.keys() - expected
    if missing or extra:
        errors = []
        if missing:
            errors.append('Missing inventory entries ' + ', '.join(sorted(missing)))
        if extra:
            errors.append('Unexpected inventory entries ' + ', '.join(sorted(extra)))
        raise ValueError('\n'.join(errors))
    return rows


def verify_payload(contents, row):
    if (
        not re.match(rb'%PDF-[0-9]\.[0-9]', contents)
        or len(contents) != row['bytes']
        or digest(contents) != row['sha256']
    ):
        raise ValueError(f"PDF signature, length or SHA-256 differs for {row['id']}.pdf.")


def receipt(catalog_bytes, corpus_bytes, rows):
    return {
        'format': 1,
        'corpusSHA256': digest(corpus_bytes),
        'catalogSHA256': digest(catalog_bytes),
        'pdfs': len(rows),
        'pages': sum(row['pages'] for row in rows.values()),
        'pdfBytes': sum(row['bytes'] for row in rows.values()),
    }


def write_zip_file(bundle, name, payload):
    entry = ZipInfo(name)
    entry.external_attr = 0o644 << 16
    bundle.writestr(entry, payload)


def pack(exports, corpus, archive):
    if archive.exists():
        raise ValueError(f'Choose a new archive path. {archive} already exists.')
    corpus_bytes = corpus.read_bytes()
    catalog_bytes = (exports / 'catalog.json').read_bytes()
    rows = read_catalog(catalog_bytes, corpus_bytes)
    names = {key: exports / f'{key}.pdf' for key in rows}
    missing = [name.name for name in names.values() if not name.is_file()]
    if missing:
        raise ValueError('Missing PDF files ' + ', '.join(sorted(missing)))
    details = receipt(catalog_bytes, corpus_bytes, rows)
    archive.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=archive.parent) as directory:
        staging = Path(directory) / archive.name
        with ZipFile(staging, 'w', ZIP_STORED) as bundle:
            write_zip_file(bundle, 'catalog.json', catalog_bytes)
            write_zip_file(bundle, 'release.json', json.dumps(details, indent=2) + '\n')
            for key in sorted(names):
                name = names[key]
                payload = name.read_bytes()
                verify_payload(payload, rows[key])
                write_zip_file(bundle, name.name, payload)
        # Publish only after the exact inventory and all of its payloads pass.
        os.link(staging, archive)
    return details


def verify_archive(archive, corpus, stage=None):
    corpus_bytes = corpus.read_bytes()
    with ZipFile(archive) as bundle:
        names = bundle.namelist()
        actual = set(names)
        if 'catalog.json' not in actual or 'release.json' not in actual:
            raise ValueError('The archive must include catalog.json and release.json.')
        catalog_bytes = bundle.read('catalog.json')
        rows = read_catalog(catalog_bytes, corpus_bytes)
        expected = {'catalog.json', 'release.json', *(f'{key}.pdf' for key in rows)}
        if actual != expected or len(names) != len(actual):
            errors = []
            if expected - actual:
                errors.append('Missing archive files ' + ', '.join(sorted(expected - actual)))
            if actual - expected:
                errors.append('Unexpected archive files ' + ', '.join(sorted(actual - expected)))
            if len(names) != len(actual):
                errors.append('Duplicate archive filenames.')
            raise ValueError('\n'.join(errors))
        details = receipt(catalog_bytes, corpus_bytes, rows)
        if details != json.loads(bundle.read('release.json')):
            raise ValueError('The archive receipt differs from its checked inventory.')
        if stage:
            stage.mkdir()
        for key, row in rows.items():
            name = f'{key}.pdf'
            if bundle.getinfo(name).file_size != row['bytes']:
                raise ValueError(f'PDF length differs for {name}.')
            payload = bundle.read(name)
            verify_payload(payload, row)
            if stage:
                (stage / name).write_bytes(payload)
        if stage:
            (stage / 'catalog.json').write_bytes(catalog_bytes)
    return details


def source_identity():
    command = ['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z']
    files = {
        name for name in subprocess.check_output(command, cwd=ROOT).split(b'\0')
        if name and (ROOT / name.decode()).is_file()
    }
    identity = hashlib.sha256()
    for name in sorted(files):
        identity.update(name + b'\0')
        identity.update(hashlib.sha256((ROOT / name.decode()).read_bytes()).digest())
    return {
        'sourceBaseCommit': subprocess.check_output(
            ['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True
        ).strip(),
        'workingSourceSHA256': identity.hexdigest(),
    }


def build_release(archive, destination):
    if not archive.is_file():
        raise ValueError(f'Print archive is missing. {archive}')
    if destination.exists():
        raise ValueError(f'Choose a new build directory. {destination} already exists.')
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as directory:
        stage = Path(directory) / 'site'
        subprocess.run(
            ['npm', 'run', 'build', '--', '--outDir', str(stage), '--emptyOutDir'],
            cwd=ROOT,
            check=True,
        )
        exports = stage / 'atlas/exports'
        if exports.exists():
            # Vite may have copied old local exports into this new staging build.
            shutil.rmtree(exports)
        details = verify_archive(archive, stage / 'atlas/corpus.json', exports)
        revision = json.loads((stage / 'atlas/print-revision.json').read_bytes())
        if revision['corpusSHA256'] != details['corpusSHA256']:
            raise ValueError('The generated print revision does not match the archive.')
        html = (stage / 'index.html').read_bytes()
        entry = re.search(rb'<script\b[^>]*\bsrc="([^"]+\.js)"', html)
        if not entry:
            raise ValueError('The built HTML has no JavaScript entry.')
        entry_path = entry.group(1).decode().lstrip('/')
        details.update(source_identity(), entryBundle=entry_path,
                       entryBundleSHA256=digest((stage / entry_path).read_bytes()))
        (stage / 'print-release-receipt.json').write_text(json.dumps(details, indent=2) + '\n')
        if destination.exists():
            raise ValueError(f'Build directory appeared during staging. {destination} already exists.')
        stage.rename(destination)
    return details


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    create = commands.add_parser('pack', help='Create a verified versioned ZIP.')
    create.add_argument('--exports', type=Path, required=True)
    create.add_argument('--corpus', type=Path, default=CORPUS)
    create.add_argument('--archive', type=Path, required=True)
    verify = commands.add_parser('verify', help='Verify a ZIP against a compiled corpus.')
    verify.add_argument('--corpus', type=Path, default=CORPUS)
    verify.add_argument('--archive', type=Path, required=True)
    build = commands.add_parser('build', help='Build and install a verified ZIP.')
    build.add_argument('--archive', type=Path, required=True)
    build.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    try:
        if args.command == 'pack':
            details = pack(args.exports, args.corpus, args.archive)
        elif args.command == 'verify':
            details = verify_archive(args.archive, args.corpus)
        else:
            details = build_release(args.archive.resolve(), args.out.resolve())
    except (BadZipFile, OSError, ValueError, KeyError, TypeError, AttributeError, subprocess.SubprocessError) as error:
        parser.exit(1, f'Print release failed. {error}\n')
    print(json.dumps(details, indent=2))


if __name__ == '__main__':
    main()
