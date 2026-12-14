# Forma kadrlaridan studiya fonini olib tashlaydi: asl surat (896×1200) -> shaffof h-kadr (WebP, alfa bilan).
# scripts/hires-kits.mjs chaqiradi: unga vazifalar JSON fayli beriladi — [{src, dst, mask, box: [minX, minY, maxX, maxY], s}].
# Niqob — isnet-general-use (rembg modeli, onnxruntime) va Formo niqobi (mask) o'zagi birlashmasi,
# chet esa studiya foni modeli bo'yicha tozalanadi:
# yarim shaffof chegara pikselidan fon rangi ayiriladi, sayt fonida kulrang hoshiya qolmaydi.
# Geometriya hires-kits.mjs dagi bilan bir xil: forma chegarasi y 142..498 (×s) ga, markaz x 300 (×s) ga.
# Kerak: Python 3 + numpy, pillow, onnxruntime; model yo'li — KIT_MODEL muhit o'zgaruvchisi.
import json
import os
import sys

import numpy as np
import onnxruntime as ort
from PIL import Image

MODEL = os.environ.get("KIT_MODEL", "isnet-general-use.onnx")
SIZE = 1024
# ML niqobining xira uchlari (soya, fon yorug'ligi) kesiladi, chet esa ~1–2 px silliq qoladi
LO, HI = 0.12, 0.88

sess = ort.InferenceSession(MODEL, providers=["CPUExecutionProvider"])


def ml_alpha(img):
    x = np.asarray(img.resize((SIZE, SIZE), Image.LANCZOS)).astype(np.float32) / 255 - 0.5
    out = sess.run(None, {sess.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]
    out = (out - out.min()) / max(1e-6, out.max() - out.min())
    a = Image.fromarray((out * 65535).astype(np.uint16)).resize(img.size, Image.BICUBIC)
    return np.clip(np.asarray(a).astype(np.float64) / 65535, 0, 1)


# Studiya foni — kadr chetlaridan kvadratik sirt (yorug'lik dog'i silliq), keyin fon deb topilgan piksellar bo'yicha aniqlanadi
def background(I, alpha):
    h, w, _ = I.shape
    yy, xx = np.mgrid[0:h, 0:w]
    X, Y = xx / w, yy / h
    A = np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y], -1)
    sel = alpha < 0.02
    coef = np.linalg.lstsq(A[sel], I[sel], rcond=None)[0]
    return A @ coef


def box(a, r):
    # (2r+1)² oyna bo'yicha o'rtacha (integral tasvir)
    pad = [(r + 1, r), (r + 1, r)] + [(0, 0)] * (a.ndim - 2)
    c = np.pad(a.astype(np.float64), pad, mode="edge").cumsum(0).cumsum(1)
    k = 2 * r + 1
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)


def components(m):
    """4-bog'langan bo'laklar: (label — h×w, 0 = fon; sizes — har bo'lak pikseli, sizes[0] = 0)"""
    h, w = m.shape
    fg = m.ravel()
    label = np.zeros(h * w, np.int32)
    sizes = [0]
    for s in np.flatnonzero(fg):
        if label[s]:
            continue
        n = len(sizes)
        label[s] = n
        stack = [s]
        size = 0
        while stack:
            p = stack.pop()
            size += 1
            x = p % w
            for q in (p - w, p + w, p - 1 if x else -1, p + 1 if x < w - 1 else -1):
                if 0 <= q < h * w and fg[q] and not label[q]:
                    label[q] = n
                    stack.append(q)
        sizes.append(size)
    return label.reshape(h, w), np.array(sizes)


# Formadan ajralib turgan bo'laklar (fon dog'i) — eng katta bo'lakning SPECK ulushidan kichiklari olib tashlanadi
SPECK = 0.03


def drop_specks(a):
    label, sizes = components(a > 0.5)
    keep = sizes >= SPECK * sizes.max()
    keep[0] = False
    # yarim shaffof chet (a ≤ 0.5) eng yaqin saqlangan bo'lak yonida qoladi
    return np.where(box(keep[label], 3) > 0, a, 0)


# Formo niqobi (Kit360Mask) chetida kulrang fon hoshiyasi bor — CORE px ichkariga qisqartiriladi
CORE = 4
EDGE = 5
CORE_MAX = 0.6


def cut(src, mask):
    img = Image.open(src).convert("RGB")
    I = np.asarray(img).astype(np.float64)
    a = np.clip((ml_alpha(img) - LO) / (HI - LO), 0, 1)
    # isnet soyadagi oq matoni (shortik, yon kadrlar) ba'zan fon deb tashlab yuboradi — Formo niqobining o'zagi doim mato
    core = box(np.asarray(Image.open(mask).convert("L")) > 127, CORE) > 1 - 1e-6 if mask else np.zeros(a.shape, bool)
    # niqob kadrning ko'p qismini qamrasa (ba'zi l-kadrlarda fonni ham "mato" deydi) — ishonib bo'lmaydi
    if core.mean() > CORE_MAX:
        core[:] = False
    # faqat isnet formasiga tegib turgan yo'qolgan joylar tiklanadi; alohida turgan bo'lak (pol soyasi) — fon
    label, _ = components(core & (a < 0.5))
    touch = np.unique(label[(box(a > 0.5, 2) > 0) & (label > 0)])
    core &= (a >= 0.5) | np.isin(label, touch)
    B = background(I, np.maximum(a, core))
    lost = core & (a < 0.5)
    if lost.any():
        # tiklangan joy chetida alfa rang bo'yicha: I = a·F + (1−a)·B, F — o'zakdan tarqatilgan mato rangi
        F = I * core[..., None]
        known = core.copy()
        for _ in range(EDGE + 1):
            fill = ~known & (box(known, 1) > 0)
            F[fill] = box(F, 1)[fill] / box(known, 1)[fill, None]
            known |= fill
        near = box(lost, EDGE + 2) > 0
        band = near & known & ~core
        FB = F - B
        den = (FB ** 2).sum(2)
        proj = np.clip(((I - B) * FB).sum(2) / np.maximum(den, 1), 0, 1)
        proj = np.where(den > 25 ** 2, proj, box(core, 1))
        a = np.maximum(a, np.where(core, 1.0, np.where(band, proj, 0.0)))
    a = drop_specks(a)
    # rangni tozalash: I = a·F + (1−a)·B  =>  F = (I − (1−a)·B) / a
    k = a[..., None]
    F = np.where(k > 0.02, (I - (1 - k) * B) / np.maximum(k, 0.02), I)
    rgba = np.dstack([np.clip(F, 0, 255), a * 255]).round().astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def place(im, box, s):
    # chegara berilmasa — kadr allaqachon 600×800 joylashuvida (l-kadr), faqat s baravar kattalashtiriladi
    if not box:
        return im.convert("RGBa").resize((round(600 * s), round(800 * s)), Image.LANCZOS).convert("RGBA")
    min_x, min_y, max_x, max_y = box
    top, th = round(142 * s), round(498 * s) - round(142 * s)
    scale = th / max(10, max_y - min_y)
    tw = round((max_x - min_x) * scale)
    dx = round(300 * s - tw / 2)
    # premultiplied holatda o'lchanadi — chetda fon rangi qaytib kelmasin
    part = im.crop((min_x, min_y, max_x, max_y)).convert("RGBa").resize((tw, th), Image.LANCZOS).convert("RGBA")
    out = Image.new("RGBA", (round(600 * s), round(800 * s)), (0, 0, 0, 0))
    out.paste(part, (dx, top))
    return out


for job in json.load(open(sys.argv[1], encoding="utf-8")):
    out = place(cut(job["src"], job.get("mask")), job.get("box"), job["s"])
    out.save(job["dst"], "WEBP", quality=90, alpha_quality=100, method=6)
    print(f"{job['dst']}  {os.path.getsize(job['dst']) // 1024} KB")
