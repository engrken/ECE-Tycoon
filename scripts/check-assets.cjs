'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const artworkFile = path.join(root, 'src', 'assets', 'artwork.ts');
const engineersFile = path.join(root, 'src', 'data', 'engineers.ts');
const equipmentFile = path.join(root, 'src', 'data', 'equipment.ts');
const facilitiesFile = path.join(root, 'src', 'data', 'facilities.ts');
const countriesFile = path.join(root, 'src', 'data', 'countries.ts');
const errors = [];
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message) {
  errors.push(message);
}

function readSource(file, label) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (error) {
    fail('Cannot read ' + label + ': ' + error.message);
    return '';
  }
}

const artwork = readSource(artworkFile, 'src/assets/artwork.ts');
const engineers = readSource(engineersFile, 'src/data/engineers.ts');
const equipment = readSource(equipmentFile, 'src/data/equipment.ts');
const facilities = readSource(facilitiesFile, 'src/data/facilities.ts');

const countries = readSource(countriesFile, 'src/data/countries.ts');

const imports = [];
const importPattern = /^import\s+([A-Za-z_$][\w$]*)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm;
let importMatch;
let lastImportEnd = 0;

while ((importMatch = importPattern.exec(artwork)) !== null) {
  const symbol = importMatch[1];
  const specifier = importMatch[2];
  const absolutePath = path.resolve(path.dirname(artworkFile), specifier);
  const relativePath = path.relative(root, absolutePath);

  lastImportEnd = importPattern.lastIndex;

  if (!relativePath || relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    fail('Artwork import escapes the repository: ' + specifier);
    continue;
  }
  if (path.extname(absolutePath).toLowerCase() !== '.png') {
    fail('Unsupported artwork file type for ' + symbol + ': ' + specifier);
    continue;
  }
  imports.push({ symbol, absolutePath, relativePath });
}

if (imports.length === 0) fail('No local artwork imports were found in src/assets/artwork.ts.');

const importedSymbols = new Set();
const importedPaths = new Set();
for (const item of imports) {
  if (importedSymbols.has(item.symbol)) fail('Duplicate artwork import symbol: ' + item.symbol);
  if (importedPaths.has(item.relativePath)) fail('The same image is imported more than once: ' + item.relativePath);
  importedSymbols.add(item.symbol);
  importedPaths.add(item.relativePath);

  let descriptor;
  try {
    descriptor = fs.openSync(item.absolutePath, 'r');
    const header = Buffer.alloc(24);
    const bytesRead = fs.readSync(descriptor, header, 0, header.length, 0);
    if (bytesRead !== header.length) {
      fail('PNG is truncated or too small: ' + item.relativePath);
    } else if (
      !header.subarray(0, 8).equals(PNG_SIGNATURE) ||
      header.toString('ascii', 12, 16) !== 'IHDR'
    ) {
      fail('Invalid PNG signature or IHDR header: ' + item.relativePath);
    } else {
      const width = header.readUInt32BE(16);
      const height = header.readUInt32BE(20);
      if (width === 0 || height === 0 || width > 8192 || height > 8192) {
        fail('PNG dimensions are invalid or exceed 8192 px: ' + item.relativePath);
      }
    }
  } catch (error) {
    fail('Missing or unreadable artwork file ' + item.relativePath + ': ' + error.message);
  } finally {
    if (descriptor !== undefined) fs.closeSync(descriptor);
  }
}

const artworkDefinitions = artwork.slice(lastImportEnd);
for (const item of imports) {
  if (!new RegExp('\\b' + item.symbol + '\\b').test(artworkDefinitions)) {
    fail('Imported artwork is not referenced by the manifest: ' + item.symbol);
  }
}

function extractObjectEntries(exportName) {
  const marker = 'export const ' + exportName;
  const declarationStart = artwork.indexOf(marker);
  if (declarationStart < 0) {
    fail('Missing artwork map: ' + exportName);
    return [];
  }

  const assignment = artwork.indexOf('=', declarationStart);
  const openingBrace = assignment < 0 ? -1 : artwork.indexOf('{', assignment);
  if (openingBrace < 0) {
    fail('Artwork map has no object literal: ' + exportName);
    return [];
  }

  let depth = 0;
  let closingBrace = -1;
  for (let index = openingBrace; index < artwork.length; index += 1) {
    if (artwork[index] === '{') depth += 1;
    if (artwork[index] === '}') {
      depth -= 1;
      if (depth === 0) {
        closingBrace = index;
        break;
      }
    }
  }
  if (closingBrace < 0) {
    fail('Artwork map is not closed: ' + exportName);
    return [];
  }

  const body = artwork.slice(openingBrace + 1, closingBrace);
  const entries = [];
  const entryPattern = /(?:'([^']+)'|"([^"]+)"|(\d+)|([A-Za-z_$][\w$-]*))\s*:\s*([A-Za-z_$][\w$]*)/g;
  let entryMatch;
  while ((entryMatch = entryPattern.exec(body)) !== null) {
    entries.push({
      key: entryMatch[1] || entryMatch[2] || entryMatch[3] || entryMatch[4],
      symbol: entryMatch[5]
    });
  }
  return entries;
}

function assertMapMatchesCatalog(name, expectedKeys) {
  const entries = extractObjectEntries(name);
  const actualKeys = entries.map(entry => entry.key);
  const expected = new Set(expectedKeys.map(String));
  const actual = new Set(actualKeys);

  if (actual.size !== actualKeys.length) fail(name + ' contains duplicate keys.');
  for (const key of expected) {
    if (!actual.has(key)) fail(name + ' is missing catalog ID: ' + key);
  }
  for (const key of actual) {
    if (!expected.has(String(key))) fail(name + ' contains an unknown ID: ' + key);
  }
  for (const entry of entries) {
    if (!importedSymbols.has(entry.symbol)) {
      fail(name + ' references an unimported artwork symbol: ' + entry.symbol);
    }
  }
  if (new Set(entries.map(entry => entry.symbol)).size !== entries.length) {
    fail(name + ' must use a distinct image for every catalog entry.');
  }
  return entries.length;
}

const engineerIds = [...engineers.matchAll(/\bid:\s*'([^']+)'/g)].map(match => match[1]);
const equipmentIds = [...equipment.matchAll(/^\s*\['([^']+)'/gm)].map(match => match[1]);
const facilityIds = [...facilities.matchAll(/\bid:\s*'([^']+)'/g)].map(match => match[1]);
// Only playable campaigns need art; planned countries are deferred on purpose.
const playableCountryIds = [...countries.matchAll(/\bid:\s*'([^']+)'[^}]*?\bstatus:\s*'active'/g)].map(match => match[1]);
if (playableCountryIds.length === 0) fail('Could not read a playable campaign in src/data/countries.ts.');
const sectorBlock = facilities.match(/export const SECTORS\s*=\s*\[([\s\S]*?)\]\s*;/);
const sectorIds = sectorBlock
  ? [...sectorBlock[1].matchAll(/\bid:\s*(\d+)/g)].map(match => match[1])
  : [];
if (!sectorBlock) fail('Could not read the SECTORS catalog in src/data/facilities.ts.');
const roleIds = [...new Set([...engineers.matchAll(/\brole:\s*'([^']+)'/g)].map(match => match[1]))];

const engineerCount = assertMapMatchesCatalog('ENGINEER_ARTWORK', engineerIds);
const equipmentCount = assertMapMatchesCatalog('EQUIPMENT_ARTWORK', equipmentIds);
const facilityCount = assertMapMatchesCatalog('FACILITY_ARTWORK', facilityIds);
const sectorCount = assertMapMatchesCatalog('SECTOR_ARTWORK', sectorIds);
const floorCount = assertMapMatchesCatalog('FLOOR_ARTWORK', sectorIds);
const campaignCount = assertMapMatchesCatalog('CAMPAIGN_ARTWORK', playableCountryIds);
const roleCount = assertMapMatchesCatalog('ROLE_ARTWORK', roleIds);

if (errors.length > 0) {
  console.error('Artwork manifest check failed:');
  for (const error of errors) console.error(' - ' + error);
  process.exitCode = 1;
} else {
  console.log(
    'Artwork manifest check passed: ' + imports.length + ' local PNG imports; ' +
    engineerCount + ' engineers; ' + equipmentCount + ' equipment items; ' +
    facilityCount + ' facilities; ' +
    sectorCount + ' sectors; ' + floorCount + ' floor environments; ' + campaignCount + ' campaigns; ' + roleCount + ' role badges.'
  );
  console.log('Visual appearance and in-app rendering still require human review.');
}
