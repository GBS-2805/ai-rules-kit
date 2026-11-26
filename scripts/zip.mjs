/*
  Minimal zip writer: stored (uncompressed) entries, fixed DOS timestamp, UTF-8
  names. Shared by the delivery-site build and the eval runner so neither depends
  on `zip` and `unzip` being installed — Git Bash on Windows has neither.

  Stored entries and a fixed timestamp make the archive depend on the entry bytes
  alone, which is what lets a checksum survive a rebuild.

    createZip([{ name: 'folder/file.txt', data: Buffer }]) -> Buffer
    readZip(buffer) -> [{ name, data }]   (stored entries only, which is all we write)
*/
const crcTable = new Uint32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  crcTable[n] = c >>> 0
}

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function uint16(value) {
  const buffer = Buffer.alloc(2)
  buffer.writeUInt16LE(value)
  return buffer
}

function uint32(value) {
  const buffer = Buffer.alloc(4)
  buffer.writeUInt32LE(value)
  return buffer
}

export function createZip(entries) {
  if (entries.length === 0) throw new Error('A zip needs at least one entry')
  if (entries.length > 0xffff) throw new Error('Too many files for a non-Zip64 archive')

  const local = []
  const central = []
  let offset = 0

  for (const { name, data } of entries) {
    const nameBytes = Buffer.from(name, 'utf8')
    const crc = crc32(data)

    const localHeader = Buffer.concat([
      uint32(0x04034b50),
      uint16(20), // version needed
      uint16(0x0800), // UTF-8 filename
      uint16(0), // stored, no compression
      uint16(0), // time
      uint16(0x0021), // date: 1980-01-01
      uint32(crc),
      uint32(data.length),
      uint32(data.length),
      uint16(nameBytes.length),
      uint16(0), // extra length
      nameBytes,
      data,
    ])

    const centralHeader = Buffer.concat([
      uint32(0x02014b50),
      uint16(20), // version made by
      uint16(20), // version needed
      uint16(0x0800), // UTF-8 filename
      uint16(0), // stored
      uint16(0), // time
      uint16(0x0021), // date
      uint32(crc),
      uint32(data.length),
      uint32(data.length),
      uint16(nameBytes.length),
      uint16(0), // extra
      uint16(0), // comment
      uint16(0), // disk
      uint16(0), // internal attributes
      uint32(0), // external attributes; extraction defaults plain files to 0644
      uint32(offset),
      nameBytes,
    ])

    local.push(localHeader)
    central.push(centralHeader)
    offset += localHeader.length
  }

  const centralBytes = Buffer.concat(central)
  const end = Buffer.concat([
    uint32(0x06054b50),
    uint16(0), // disk
    uint16(0), // central directory disk
    uint16(entries.length),
    uint16(entries.length),
    uint32(centralBytes.length),
    uint32(offset),
    uint16(0), // comment
  ])

  return Buffer.concat([...local, centralBytes, end])
}

// The inverse of createZip, so a check can read an archive back without unzip.
export function readZip(buffer) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  if (end < 0) throw new Error('Not a zip: no end-of-central-directory record')
  const count = buffer.readUInt16LE(end + 10)
  let offset = buffer.readUInt32LE(end + 16)

  const entries = []
  for (let index = 0; index < count; index += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('Not a zip: bad central directory header')
    const method = buffer.readUInt16LE(offset + 10)
    const size = buffer.readUInt32LE(offset + 20)
    const nameLength = buffer.readUInt16LE(offset + 28)
    const extraLength = buffer.readUInt16LE(offset + 30)
    const commentLength = buffer.readUInt16LE(offset + 32)
    const localOffset = buffer.readUInt32LE(offset + 42)
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength)

    if (method !== 0) throw new Error(`${name} is compressed; this writer only stores`)
    if (name.startsWith('/') || name.split('/').includes('..')) {
      throw new Error(`Refusing a path outside the archive: ${name}`)
    }

    const start = localOffset + 30 + buffer.readUInt16LE(localOffset + 26) + buffer.readUInt16LE(localOffset + 28)
    entries.push({ name, data: buffer.subarray(start, start + size) })
    offset += 46 + nameLength + extraLength + commentLength
  }
  return entries
}
