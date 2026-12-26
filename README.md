# cad-bom-cleaner

Zero-dependency TypeScript utility for cleaning, deduplicating, and normalizing Bill of Materials (BOM) CSV exports from **AutoCAD**, **Autodesk Fusion**, and **ArchiCAD**.

## Features
- Flexible header detection (`Part Number`/`Code`/`ID`, `Qty`/`Count`, `Length`/`Size`)
- Handles both comma (`,`) and European semicolon (`;`) CSV delimiters
- Normalizes mixed units (`mm`, `cm`, `m`, `in`) into millimeters
- Deduplicates matching parts and sums quantities automatically

## Quick Start

```bash
npm install
npm test
npm run check-types
```

## Example

```ts
import { cleanBomCsv, formatBomAsCsv } from './src/index.js'

const raw = `Part Number,Description,Material,Qty,Length
br-01,L-Bracket,Steel 304,2,12 cm
BR-01,L-Bracket,steel 304,3,120 mm`

const items = cleanBomCsv(raw)
console.log(formatBomAsCsv(items))
```

## License
MIT
