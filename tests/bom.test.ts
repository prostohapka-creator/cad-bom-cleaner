import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  cleanBomCsv,
  formatBomAsCsv,
  parseLengthToMm,
} from '../src/index.ts'

describe('parseLengthToMm', () => {
  it('converts mm, cm, m, and inches to millimeters', () => {
    assert.equal(parseLengthToMm('250 mm'), 250)
    assert.equal(parseLengthToMm('12.5cm'), 125)
    assert.equal(parseLengthToMm('1,2 m'), 1200)
    assert.equal(parseLengthToMm('2 in'), 50.8)
    assert.equal(parseLengthToMm(''), null)
  })
})

describe('cleanBomCsv', () => {
  it('merges duplicate rows and normalizes units and casing', () => {
    const rawCsv = [
      'Part Number,Description,Material,Qty,Length',
      'br-01,L-Bracket,Steel 304,2,12 cm',
      'BR-01,L-Bracket,steel 304,3,120 mm',
      'bolt-m6,Hex Bolt M6,Stainless,4,25mm',
    ].join('\n')

    const cleaned = cleanBomCsv(rawCsv)
    assert.equal(cleaned.length, 2)
    assert.deepEqual(cleaned[0], {
      partNumber: 'BOLT-M6',
      name: 'Hex Bolt M6',
      material: 'Stainless',
      quantity: 4,
      lengthMm: 25,
    })
    assert.deepEqual(cleaned[1], {
      partNumber: 'BR-01',
      name: 'L-Bracket',
      material: 'Steel 304',
      quantity: 5,
      lengthMm: 120,
    })
  })

  it('supports semicolon-delimited European CSV exports', () => {
    const rawCsv = [
      'Code;Name;Mat;Count;Size',
      'P-100;Aluminum Rail;6061-T6;2;1,5 m',
    ].join('\n')

    const cleaned = cleanBomCsv(rawCsv)
    assert.equal(cleaned[0].lengthMm, 1500)
    assert.equal(cleaned[0].quantity, 2)
  })
})

describe('formatBomAsCsv', () => {
  it('exports normalized BOM rows as standard CSV', () => {
    const csv = formatBomAsCsv([
      {
        partNumber: 'BR-01',
        name: 'L-Bracket',
        material: 'Steel 304',
        quantity: 5,
        lengthMm: 120,
      },
    ])

    const lines = csv.split('\n')
    assert.equal(
      lines[0],
      '"Part Number","Name","Material","Quantity","Length (mm)"',
    )
    assert.equal(lines[1], '"BR-01","L-Bracket","Steel 304",5,120')
  })
})
