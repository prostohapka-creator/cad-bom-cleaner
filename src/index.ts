export interface BomItem {
  partNumber: string
  name: string
  material: string
  quantity: number
  lengthMm: number | null
}

const UNIT_TO_MM: Record<string, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  in: 25.4,
  inch: 25.4,
}

/**
 * Parses a dimension string such as "120 mm", "12.5cm", "1.2 m", or "2 in" into millimeters.
 */
export function parseLengthToMm(raw: string | undefined): number | null {
  if (!raw) return null
  const trimmed = raw.trim().toLowerCase().replace(',', '.')
  if (!trimmed) return null

  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(mm|cm|m|in|inch)?$/)
  if (!match) return null

  const value = Number(match[1])
  const unit = match[2] ?? 'mm'
  const factor = UNIT_TO_MM[unit]
  if (!Number.isFinite(value) || !factor) return null

  return Math.round(value * factor * 100) / 100
}

function splitCsvLine(line: string, delimiter: ',' | ';'): string[] {
  const cells: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  cells.push(current.trim())
  return cells
}

function findColumn(headers: string[], aliases: string[]): number {
  const normalized = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''))
  return normalized.findIndex((h) => aliases.includes(h))
}

/**
 * Parses a raw BOM CSV exported from AutoCAD, Fusion, or ArchiCAD and merges duplicate parts.
 */
export function cleanBomCsv(csvText: string): BomItem[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  if (lines.length < 2) return []

  const delimiter: ',' | ';' = lines[0].includes(';') ? ';' : ','
  const headers = splitCsvLine(lines[0], delimiter)
  const partCol = findColumn(headers, ['partnumber', 'partno', 'id', 'code', 'item'])
  const nameCol = findColumn(headers, ['name', 'description', 'title', 'partname'])
  const matCol = findColumn(headers, ['material', 'mat', 'finish'])
  const qtyCol = findColumn(headers, ['qty', 'quantity', 'count', 'pcs'])
  const lenCol = findColumn(headers, ['length', 'lengthmm', 'size', 'dim'])

  const merged = new Map<string, BomItem>()

  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line, delimiter)
    const partNumber = (partCol >= 0 ? cells[partCol] : '').toUpperCase().trim()
    const name = (nameCol >= 0 ? cells[nameCol] : '').trim()
    const material = (matCol >= 0 ? cells[matCol] : 'Unspecified').trim() || 'Unspecified'
    const rawQty = qtyCol >= 0 ? Number(cells[qtyCol]) : 1
    const quantity = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1
    const lengthMm = lenCol >= 0 ? parseLengthToMm(cells[lenCol]) : null

    if (!partNumber && !name) continue

    const key = `${partNumber}|${name.toLowerCase()}|${material.toLowerCase()}|${lengthMm ?? ''}`
    const existing = merged.get(key)
    if (existing) {
      existing.quantity += quantity
    } else {
      merged.set(key, {
        partNumber: partNumber || 'N/A',
        name: name || partNumber,
        material,
        quantity,
        lengthMm,
      })
    }
  }

  return Array.from(merged.values()).sort((a, b) =>
    a.partNumber.localeCompare(b.partNumber),
  )
}

export function formatBomAsCsv(items: BomItem[]): string {
  const header = '"Part Number","Name","Material","Quantity","Length (mm)"'
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`
  const rows = items.map((item) =>
    [
      escape(item.partNumber),
      escape(item.name),
      escape(item.material),
      String(item.quantity),
      item.lengthMm !== null ? String(item.lengthMm) : '',
    ].join(','),
  )
  return [header, ...rows].join('\n')
}
