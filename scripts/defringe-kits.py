# Shaffof kadrlar (h*/m*.webp) chetidagi och studiya hoshiyasini olib tashlaydi: chekka rangini ichkaridagi mato rangi
# bilan almashtiradi va alfaning eng chekka 1 px ini kesadi. Chelsi (che) — to'q forma: fonga tegib turgan oq bo'laklar
# (yeng va tana orasidagi oq uchburchak) ham olib tashlanadi.
# Ishlatish: python scripts/defringe-kits.py --inplace public/kits/*/h?.webp public/kits/*/m?.webp
#           python scripts/defringe-kits.py --gaps public/kits/fcb/h4.webp public/kits/psg/h4.webp public/kits/pt/h4.webp
#           (--gaps faqat ko'rib tekshirilgan kadrlarga: kant, harf va gerbdagi oq qismlarni ham o'chirib yuborishi mumkin)
import sys, numpy as np, cv2
from PIL import Image

def gaps(im):
    """Siluet chetidagi kichik oq bo'laklar (yeng va tana orasidagi studiya yorug'i) — shaffof qilinadi.
    Asosan oq formalarda (rm, en) o'tkazib yuboriladi: u yerda oq burma va soyalar matoning o'zi."""
    a = np.asarray(im.split()[3]).astype(np.float32)
    rgb = np.asarray(im.convert('RGB')).astype(np.float32)
    s = im.width / 1800.0
    L = rgb.mean(2); C = rgb.max(2) - rgb.min(2)
    wh = ((L > 185) & (C < 30) & (a > 128)).astype(np.uint8)
    if wh.sum() > 0.25 * (a > 128).sum():
        return im, 0
    dist = cv2.distanceTransform((a >= 20).astype(np.uint8), cv2.DIST_L2, 3)
    n, lab, st, _ = cv2.connectedComponentsWithStats(wh, connectivity=8)
    kill = np.zeros(a.shape, bool)
    for j in range(1, n):
        x, y, w_, h_, area = st[j]
        if area < 20 * s * s or area > 900 * s * s or h_ > 140 * s or w_ > 60 * s:
            continue  # chiziq (lampas, kant), yozuv yoki juda mayda nuqta
        m = lab == j
        if dist[m].min() > 30 * s:
            continue  # ichkarida — gerb yoki logo qismi
        kill |= m
    if not kill.any():
        return im, 0
    kill = cv2.dilate(kill.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    kill &= (L > 120)  # kengaytirilgan chet faqat och piksellarni oladi, mato emas
    a2 = np.where(kill, 0, a)
    return Image.fromarray(np.dstack([rgb, a2]).astype(np.uint8), 'RGBA'), int(kill.sum())


def fix(im, white=False):
    a = np.asarray(im.split()[3]).astype(np.float32)
    rgb = np.asarray(im.convert('RGB')).astype(np.float32)
    s = im.width / 1800.0
    if white:
        # dark kits only: near-white studio outline/gaps that touch the background are not fabric
        L0 = rgb.mean(2); C0 = rgb.max(2) - rgb.min(2)
        wh = ((L0 > 150) & (C0 < 40) & (a > 0)).astype(np.uint8)
        bgd = cv2.dilate((a < 20).astype(np.uint8), np.ones((3, 3), np.uint8))
        near = cv2.dilate((a < 20).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(90 * s) | 1,) * 2))
        n, lab = cv2.connectedComponents(wh, connectivity=8)
        touch = np.unique(lab[(bgd > 0) & (wh > 0)]); touch = touch[touch > 0]
        kill = np.isin(lab, touch) & (near > 0)
        kill = cv2.dilate(kill.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        a = np.where(kill, 0, a).astype(np.float32)
    r = max(2, int(round(7 * s)))
    fg = (a > 128).astype(np.uint8)
    inner = cv2.erode(fg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)).astype(np.float32)
    band = (a > 0) & (inner == 0)
    # fabric colour just inside the edge (normalised blur of interior pixels)
    ref = np.zeros_like(rgb); den = np.zeros(a.shape, np.float32)
    for sig in (4 * s, 10 * s, 24 * s):
        n = cv2.GaussianBlur(rgb * inner[..., None], (0, 0), sig); d = cv2.GaussianBlur(inner, (0, 0), sig)
        take = (den < 0.05) & (d > 0.02)
        ref[take] = n[take] / d[take, None]; den[take] = d[take]
    L = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    Lr = ref @ np.array([0.299, 0.587, 0.114], np.float32)
    w = np.clip((L - Lr - 8) / 25, 0, 1) * band * (den > 0.02)
    out = rgb * (1 - w[..., None]) + ref * w[..., None]
    # trim the outermost 1px of alpha (anti-aliased rim keeps the bright studio colour)
    a2 = np.minimum(a, cv2.erode(a, np.ones((3, 3), np.uint8)))
    return Image.fromarray(np.dstack([np.clip(out, 0, 255), a2]).astype(np.uint8), 'RGBA')

if __name__ == '__main__':
    if sys.argv[1] == '--gaps':
        # faqat siluet chetidagi oq bo'laklar (chekka hoshiya allaqachon tozalangan kadrlar uchun)
        for p in sys.argv[2:]:
            im = Image.open(p).convert('RGBA'); o, n = gaps(im)
            if n:
                o.save(p, 'WEBP', quality=90, alpha_quality=100, method=6)
                print(p, n)
        sys.exit(0)
    dst = sys.argv[1]
    for p in sys.argv[2:]:
        im = Image.open(p).convert('RGBA'); o = fix(im, white='/che/' in p)
        if dst == '--inplace': o.save(p, 'WEBP', quality=90, alpha_quality=100, method=6)
        else:
            import os; o.save(os.path.join(dst, p.replace('/', '_')), 'PNG')
        print(p)
