// Generates a small, valid PDF used as the sample publication download.
// Output: client/public/media/demo/sample-publication.pdf
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(
  __dirname,
  "..",
  "..",
  "client",
  "public",
  "media",
  "demo",
  "sample-publication.pdf"
);

const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

const lines = [
  ["18", "Sample Publication — Demonstration Content"],
  ["11", "Ajayi Crowther University — Sustainable Development Goals Portal"],
  ["11", ""],
  ["11", "This document is a placeholder PDF used by the ACU SDG Portal"],
  ["11", "demo dataset so that the 'Download PDF' feature can be previewed."],
  ["11", "It is NOT a real research publication."],
  ["11", ""],
  ["11", "Replace this file and the corresponding publication record with a"],
  ["11", "verified document before launch."],
  ["11", ""],
  ["11", "Portal: https://sdg.acu.edu.ng"],
];

let y = 770;
let stream = "";
for (const [size, text] of lines) {
  stream += `BT /F1 ${size} Tf 60 ${y} Td (${esc(text)}) Tj ET\n`;
  y -= Number(size) + 9;
}

const objects = [];
objects.push("<< /Type /Catalog /Pages 2 0 R >>");
objects.push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
objects.push(
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>"
);
objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
objects.push(`<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}endstream`);

let pdf = "%PDF-1.4\n";
const offsets = [0];
objects.forEach((obj, i) => {
  offsets.push(Buffer.byteLength(pdf, "latin1"));
  pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
});

const xrefOffset = Buffer.byteLength(pdf, "latin1");
pdf += `xref\n0 ${objects.length + 1}\n`;
pdf += "0000000000 65535 f \n";
for (let i = 1; i <= objects.length; i++) {
  pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
}
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, pdf, "latin1");
console.log("Wrote", outPath, Buffer.byteLength(pdf, "latin1"), "bytes");
