// Forma 360° kadrlarining yuqori sifatli, foni olib tashlangan nusxasi: public/kits/<jamoa>/h0..h7.webp (1800×2400, alfa bilan),
// uzun yengli kadrlar uchun m0..m7.webp.
// Manba — Formo'dagi asl suratlar (frontend/src/pages/Superadmin/Kit360/import/<jamoa>/f0..f7.jpg, 896×1200).
// Geometriya Formo'ning process_team.mjs bilan bir xil (o'sha C# niqob, o'sha chegara), faqat S baravar katta:
// forma y 142..498 o'rniga 142·S..498·S ga, markaz x 300 o'rniga 300·S ga joylanadi. Shuning uchun h-kadr f-kadrning
// aynan S× nusxasi — o'lchov (ism/raqam joyi) 600×800 f-kadrda qoladi, chizish esa h-kadrdan.
// S = 3: forma asl suratdagi o'lchamida (~1070 px) qoladi — kichraytirilmaydi ham, sun'iy cho'zilmaydi ham.
// Fon scripts/matte-kits.py da olib tashlanadi (isnet niqobi + chet rangini tozalash).
// Keyin: scripts/delogo-kits.py (brend logotiplari), scripts/defringe-kits.py (chekka hoshiya), scripts/kit-thumbs.py (eskizlar).
// Ishlatish: KIT_PYTHON=<python> KIT_MODEL=<isnet-general-use.onnx> node scripts/hires-kits.mjs [Formo papkasi] [jamoa ...]
// (faqat Windows: chegara PowerShell + System.Drawing'da hisoblanadi)
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const FORMO = path.resolve(process.argv[2] || "../Formo");
const KIT360 = path.join(FORMO, "frontend/src/pages/Superadmin/Kit360");
const IMPORT = path.join(KIT360, "import");
const OUT = path.resolve("public/kits");
const S = 3;
const only = process.argv.slice(3);

// Formo skriptidagi C# niqob (Kit360Mask.Garment) — o'zgartirilmasdan olinadi
const src = fs.readFileSync(path.join(KIT360, "process_team.mjs"), "utf8");
const csharp = src.slice(src.indexOf('Add-Type -TypeDefinition @"'), src.indexOf('"@', src.indexOf('Add-Type -TypeDefinition @"')) + 2);
if (!csharp.includes("Kit360Mask")) throw new Error("process_team.mjs ichida Kit360Mask topilmadi");

const ps = String.raw`
Add-Type -AssemblyName System.Drawing
${csharp.replace(/\\\\/g, "\\")}
Add-Type -TypeDefinition @"
public static class Kit360Box {
  // process_team.mjs dagi forma chegarasi (niqob bo'yicha min/max)
  public static int[] Of(byte[] mask, int w, int h) {
    int minX = w, maxX = 0, minY = h, maxY = 0;
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (mask[y * w + x] != 0) {
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    return new int[] { minX, minY, maxX, maxY };
  }
  // niqob -> oq/qora ARGB piksellar (PNG ga yozish uchun)
  public static byte[] Argb(byte[] mask) {
    var o = new byte[mask.Length * 4];
    for (int p = 0; p < mask.Length; p++) { byte v = mask[p] != 0 ? (byte)255 : (byte)0; o[p * 4] = v; o[p * 4 + 1] = v; o[p * 4 + 2] = v; o[p * 4 + 3] = 255; }
    return o;
  }
}
"@
function Box($srcPath, $maskPath) {
  $bmp = [System.Drawing.Bitmap]::new($srcPath)
  $sw = $bmp.Width; $sh = $bmp.Height
  $rect = [System.Drawing.Rectangle]::new(0, 0, $sw, $sh)
  $d = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $bytes = [byte[]]::new($sw * $sh * 4)
  [System.Runtime.InteropServices.Marshal]::Copy($d.Scan0, $bytes, 0, $bytes.Length)
  $bmp.UnlockBits($d); $bmp.Dispose()
  $mask = [Kit360Mask]::Garment($bytes, $sw, $sh)
  $b = [Kit360Box]::Of($mask, $sw, $sh)
  # niqob matte-kits.py ga ham beriladi: isnet oq matoni kulrang fon yonida ba'zan tushirib qoldiradi
  $m = [System.Drawing.Bitmap]::new($sw, $sh, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $md = $m.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::WriteOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $out = [Kit360Box]::Argb($mask)
  [System.Runtime.InteropServices.Marshal]::Copy($out, 0, $md.Scan0, $out.Length)
  $m.UnlockBits($md); $m.Save($maskPath, [System.Drawing.Imaging.ImageFormat]::Png); $m.Dispose()
  Write-Output "BOX|$srcPath|$($b[0])|$($b[1])|$($b[2])|$($b[3])"
}
`;

const teams = fs.readdirSync(IMPORT).filter((t) => fs.existsSync(path.join(OUT, t)) && (!only.length || only.includes(t)));
const frames = [];
for (const t of teams) {
  for (let i = 0; i < 8; i += 1) {
    const from = path.join(IMPORT, t, `f${i}.jpg`);
    if (fs.existsSync(from)) frames.push({ src: from, dst: path.join(OUT, t, `h${i}.webp`) });
  }
  // Uzun yengli kadrlarning (l0..l7) asl surati yo'q — 600×800 l-kadrning o'zidan foni olinib, S× kattalashtiriladi (m0..m7.webp).
  // Ular allaqachon 600×800 joylashuvida: chegara kerak emas, niqob esa kerak (isnet oq shalvarni kulrang fonda yo'qotadi)
  for (let i = 0; i < 8; i += 1) {
    const from = path.join(OUT, t, `l${i}.jpg`);
    if (fs.existsSync(from)) frames.push({ src: from, dst: path.join(OUT, t, `m${i}.webp`), placed: true });
  }
}

const tmp = path.resolve(`.hires-${process.pid}`);
fs.mkdirSync(tmp);
frames.forEach((f, i) => { f.mask = path.join(tmp, `${i}.png`); });
fs.writeFileSync(`${tmp}.ps1`, ps + frames.map((f) => `Box "${f.src}" "${f.mask}"\n`).join(""));
const res = spawnSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", `${tmp}.ps1`], { encoding: "utf8", maxBuffer: 1 << 24 });
fs.unlinkSync(`${tmp}.ps1`);
if (res.status !== 0) {
  fs.rmSync(tmp, { recursive: true });
  process.stderr.write(res.stderr);
  process.exit(res.status ?? 1);
}
const boxes = new Map(res.stdout.split(/\r?\n/).filter((l) => l.startsWith("BOX|")).map((l) => {
  const [, file, ...b] = l.split("|");
  return [file, b.map(Number)];
}));

const missing = frames.filter((f) => !boxes.has(f.src));
if (missing.length) throw new Error(`chegara topilmadi: ${missing.map((f) => f.src).join(", ")}`);
const jobs = frames.map(({ placed, ...f }) => ({ ...f, box: placed ? null : boxes.get(f.src), s: S }));
fs.writeFileSync(`${tmp}.json`, JSON.stringify(jobs));
const py = spawnSync(process.env.KIT_PYTHON || "python", [path.resolve("scripts/matte-kits.py"), `${tmp}.json`], { stdio: "inherit" });
fs.unlinkSync(`${tmp}.json`);
fs.rmSync(tmp, { recursive: true });
process.exit(py.status ?? 1);
