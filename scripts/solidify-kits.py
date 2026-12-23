# Uzun yengli (shalvarli) kadrlar: matte soyadagi oq matoni (shalvar ichki tomoni, oyoqlar orasi) yarim shaffof qilib
# qo'ygan — sayt foni dog' bo'lib ko'rinardi. Shunday joylar qayta to'liq qilinadi, kichik teshiklar to'ldiriladi,
# siluet cheti silliqlanadi, tanadan ajralgan bo'laklar (pol soyasi) olib tashlanadi. GAP_FIX — oyoqlar orasini qo'lda
# belgilangan kadrlar. Ishlatish: python scripts/solidify-kits.py --inplace public/kits/*/m?.webp
import sys, os
import numpy as np, cv2
from PIL import Image

CLOSE = 70

# Matte oyoqlar orasini noto'g'ri kesgan kadrlar: haqiqiy bo'shliq — shu ko'pburchak (1800x2400 koordinatada),
# quti ichida undan tashqarisi mato
GAP_FIX = {'mci/m4': {'box': (830, 1200, 980, 1640), 'poly': [(902, 1318), (832, 1640), (968, 1640)]}}

def solid(im, key=None):
    a = np.asarray(im.split()[3]).astype(np.float32)
    rgb = np.asarray(im.convert('RGB')).astype(np.float32)
    s = im.width / 1800.0
    weak = (a < 40).astype(np.uint8)
    # small enclosed holes (not connected to the frame border) are fabric
    n, lab, st, _ = cv2.connectedComponentsWithStats(weak, connectivity=4)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    fill = np.zeros(a.shape, bool)
    for j in range(1, n):
        if j in border:
            continue
        if st[j, 4] < 6000 * s * s:
            fill |= lab == j
    bg = (weak > 0) & ~fill
    dist = cv2.distanceTransform((~bg).astype(np.uint8), cv2.DIST_L2, 3)
    a2 = a.copy()
    inner = (dist > 2.5 * s) & ((a >= 40) | fill)
    a2[inner] = 255
    # hole pixels have no reliable colour — take it from opaque neighbours
    if fill.any():
        known = (a >= 200).astype(np.float32)
        num = cv2.GaussianBlur(rgb * known[..., None], (0, 0), 6 * s); den = cv2.GaussianBlur(known, (0, 0), 6 * s)
        ref = num / np.maximum(den, 1e-3)[..., None]
        rgb[fill] = ref[fill]
    # zinapoya chetlarni silliqlash: siluet niqobi yumshatilib qayta chegaralanadi
    m = (a2 >= 128).astype(np.float32)
    ms = cv2.GaussianBlur(m, (0, 0), 5 * s) > 0.5
    grow = ms & (m == 0)
    if grow.any():
        known = (a2 >= 200).astype(np.float32)
        num = cv2.GaussianBlur(rgb * known[..., None], (0, 0), 6 * s); den = cv2.GaussianBlur(known, (0, 0), 6 * s)
        ref = num / np.maximum(den, 1e-3)[..., None]
        rgb[grow] = ref[grow]
    edge = cv2.GaussianBlur(ms.astype(np.float32), (0, 0), 0.8 * s) * 255
    a3 = np.where(ms, np.maximum(np.minimum(a2, 255), edge), np.minimum(a2, edge))
    a3 = np.where(cv2.erode(ms.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0, 255, a3)
    fix = GAP_FIX.get(key)
    if fix:
        x0, y0, x1, y1 = fix['box']
        poly = np.zeros(a3.shape, np.uint8)
        cv2.fillPoly(poly, [np.array(fix['poly'], np.int32)], 1)
        boxm = np.zeros(a3.shape, bool); boxm[y0:y1, x0:x1] = True
        make = boxm & (poly == 0) & (a3 < 250)
        Lk = rgb.mean(2); Ck = rgb.max(2) - rgb.min(2)
        # rang faqat shalvar matosidan (och, neytral) olinadi — tepadagi futbolka rangi aralashmasin
        known = ((a3 >= 250) & (Lk > 150) & (Ck < 30)).astype(np.float32) * (~boxm | (poly == 0))
        ref = np.zeros_like(rgb); den = np.zeros(a3.shape, np.float32)
        for sig in (8, 20, 45):
            n_ = cv2.GaussianBlur(rgb * known[..., None], (0, 0), sig); d_ = cv2.GaussianBlur(known, (0, 0), sig)
            take = (den < 0.15) & (d_ > 0.15)
            ref[take] = n_[take] / d_[take, None]; den[take] = d_[take]
        rgb[make] = ref[make]
        a3[make] = 255
        a3[boxm & (poly > 0)] = 0
        a3 = np.where(boxm, cv2.GaussianBlur(a3, (0, 0), 1.0), a3)
    # tanadan ajralgan bo'laklar (oyoq ostidagi pol soyasi) olib tashlanadi — faqat katta bo'laklar qoladi
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats((a3 > 20).astype(np.uint8), connectivity=8)
    if n2 > 2:
        big = st2[1:, 4].max()
        for j in range(1, n2):
            if st2[j, 4] < 0.05 * big:
                a3[lab2 == j] = 0
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a3]).astype(np.uint8), 'RGBA'), int((np.abs(a3 - a) > 8).sum())

if __name__ == '__main__':
    dst = sys.argv[1]
    for p in sys.argv[2:]:
        key = '/'.join(p.replace(chr(92), '/').split('/')[-2:]).rsplit('.', 1)[0]
        o, n = solid(Image.open(p).convert('RGBA'), key)
        if dst == '--inplace':
            o.save(p, 'WEBP', quality=90, alpha_quality=100, method=6)
        else:
            o.save(os.path.join(dst, p.replace('/', '_') + '.png'))
        print(p, n)
