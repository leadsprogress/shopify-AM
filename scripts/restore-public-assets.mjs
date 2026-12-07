import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
const bundleDirectory = path.join(projectRoot, 'asset-bundles');
const bundles = readdirSync(bundleDirectory).filter((name) => name.endsWith('.zip')).sort();

for (const bundleName of bundles) {
  const archive = readFileSync(path.join(bundleDirectory, bundleName));
  let offset = 0;

  while (offset + 30 <= archive.length && archive.readUInt32LE(offset) === 0x04034b50) {
    const flags = archive.readUInt16LE(offset + 6);
    const method = archive.readUInt16LE(offset + 8);
    const compressedSize = archive.readUInt32LE(offset + 18);
    const nameLength = archive.readUInt16LE(offset + 26);
    const extraLength = archive.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const name = archive.subarray(nameStart, nameStart + nameLength).toString('utf8');
    const dataStart = nameStart + nameLength + extraLength;
    const dataEnd = dataStart + compressedSize;
    const outputPath = path.resolve(projectRoot, name);

    if ((flags & 0x0008) !== 0 || method !== 0) throw new Error(`Unsupported ZIP entry in ${bundleName}: ${name}`);
    if (!name.startsWith('public/') || !outputPath.startsWith(`${path.join(projectRoot, 'public')}${path.sep}`)) {
      throw new Error(`Unexpected asset path in ${bundleName}: ${name}`);
    }
    if (dataEnd > archive.length) throw new Error(`Truncated ZIP entry in ${bundleName}: ${name}`);

    mkdirSync(path.dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, archive.subarray(dataStart, dataEnd));
    offset = dataEnd;
  }
}
