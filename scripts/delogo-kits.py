# Forma kadrlaridan ishlab chiqaruvchi logotiplarini (Nike, Adidas, Puma, Macron) o'chiradi — klub gerbi va homiy qoladi.
# Qutilar scripts/kit-logo-boxes.json da: {"<jamoa>_<f|l>": {"<kadr>": [[x0, y0, x1, y1, rejim?], ...]}}, koordinatalar
# 600×800 f/l kadrida; h*.webp (3×), h*.jpg (2.5×) va m*.webp (3×) shu qutilardan hisoblanadi.
# Rejimlar: "" — quti chetida uchramaydigan rang; "l" / "L" — to'q matodagi och logo (L — xira logo uchun);
# "w" — oq matodagi rangli logo (qutidan o'tib ketadigan chiziqlar saqlanadi); "W" — "w", lekin chiziq filtri yo'q;
# "k" — chiziqli matodagi qora logo; "v" — vertikal chiziqlarni quti ustidan va ostidan qayta chizadi.
# scripts/hires-kits.mjs kadrlarni qayta yasasa, shu skript (keyin defringe-kits.py va kit-thumbs.py) qayta ishga tushiriladi.
# Ishlatish: python scripts/delogo-kits.py scripts/kit-logo-boxes.json public/kits [--dry <papka>]
import sys, json, os
import numpy as np, cv2
from PIL import Image

boxes = json.load(open(sys.argv[1])); K = sys.argv[2]
dry = sys.argv[4] if len(sys.argv) > 4 and sys.argv[3] == '--dry' else None
THR = 40

def process(rgb, garment, bxs, s):
    """rgb: HxWx3 uint8, garment: HxW bool, bxs in base coords, s: scale. Returns new rgb, mask."""
    out = rgb.copy(); H, W = garment.shape; allm = np.zeros((H, W), bool)
    for bxd in bxs:
        x0, y0, x1, y1 = bxd[:4]; mode = bxd[4] if len(bxd) > 4 else ''
        X0, Y0, X1, Y1 = [int(round(v * s)) for v in (x0, y0, x1, y1)]
        p = int(24 * s)
        cx0, cy0, cx1, cy1 = max(0, X0 - p), max(0, Y0 - p), min(W, X1 + p), min(H, Y1 + p)
        c = out[cy0:cy1, cx0:cx1].copy(); g = garment[cy0:cy1, cx0:cx1]
        cf = c.copy()
        if (~g).any() and g.any():
            cf[~g] = np.median(c[g], axis=0).astype(np.uint8)
        # logo = pixels inside the box whose colour never occurs on the box's ring (fabric/stripe colours do)
        bl, bt, br, bb = X0 - cx0, Y0 - cy0, X1 - cx0, Y1 - cy0
        bx = np.zeros(g.shape, bool); bx[bt:bb, bl:br] = True
        ring = bx & ~cv2.erode(bx.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & g
        rc = cf[ring].astype(np.float32)
        if len(rc) > 400: rc = rc[np.linspace(0, len(rc) - 1, 400).astype(int)]
        inner = bx & g
        px = cf[inner].astype(np.float32)
        dist = np.full(len(px), 1e9, np.float32)
        for i0 in range(0, len(rc), 50):
            dd = ((px[:, None, :] - rc[None, i0:i0 + 50, :]) ** 2).sum(2).min(1)
            dist = np.minimum(dist, dd)
        m = np.zeros(g.shape, bool); m[inner] = np.sqrt(dist) > THR
        if mode == 'v':
            # vertical stripes: rebuild the box column by column from the rows just above and below it
            k_ = max(2, int(3 * s))
            top = cf[bt - k_:bt].astype(np.float32).mean(0); bot = cf[bb:bb + k_].astype(np.float32).mean(0)
            hh = bb - bt
            # horizontal drift of the stripes between the row above and the row below the box
            pt, pb = top.mean(1), bot.mean(1)
            best, dbest = 1e18, 0
            span = int(hh * 0.8) + 1
            for dd in range(-span, span + 1):
                lo, hi = max(0, dd), min(len(pt), len(pt) + dd)
                e = np.abs(pt[lo:hi] - pb[lo - dd:hi - dd]).mean()
                if e < best: best, dbest = e, dd
            xs = np.arange(cf.shape[1], dtype=np.float32)
            for r_ in range(hh):
                a_ = (r_ + 0.5) / hh
                sh_ = dbest * a_
                rt = np.stack([np.interp(xs + sh_, xs, top[:, q]) for q in range(3)], 1)
                rb = np.stack([np.interp(xs + sh_ - dbest, xs, bot[:, q]) for q in range(3)], 1)
                row = (rt * (1 - a_) + rb * a_)[bl:br]
                gm = g[bt + r_, bl:br]
                c[bt + r_, bl:br][gm] = row[gm].astype(np.uint8)
            out[cy0:cy1, cx0:cx1] = c; allm[cy0:cy1, cx0:cx1] |= bx & g
            continue
        if mode == 'W': mode = 'w0'
        lt = 12 if mode == 'L' else 25
        if mode == 'L': mode = 'l'
        if mode in ('k', 'l', 'w', 'w0'):
            # k: dark logo, l: light logo on dark fabric, w: anything not white on white fabric;
            # stripes/piping running right through the box are kept
            gy = cv2.cvtColor(cf, cv2.COLOR_RGB2GRAY).astype(int)
            ch = cf.max(2).astype(int) - cf.min(2).astype(int)
            if mode == 'k': m = inner & (gy < 110)
            elif mode == 'l': m = inner & ((gy > np.median(gy[inner]) + lt) | (ch > np.median(ch[inner]) + 35))
            else: m = inner & ((gy < np.median(gy[inner]) - 20) | (ch > 22))  # w / w0
            n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
            for j in range(1, n if mode in ('k', 'w') else 1):
                x, y, w_, h_, _a = st[j]
                if (y <= bt + 1 and y + h_ >= bb - 1) or (x <= bl + 1 and x + w_ >= br - 1): m[lab == j] = False
        # drop speckles
        n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
        for j in range(1, n):
            if st[j, 4] < 2 * s * s: m[lab == j] = False
        m = cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(2 * s) * 2 + 1,) * 2)) > 0
        m &= g
        # inpaint: unknown = logo + background (so bg colour doesn't bleed in)
        unk = (m | ~g).astype(np.uint8) * 255
        filled = cv2.inpaint(cf, unk, max(3, int(4 * s)), cv2.INPAINT_TELEA)
        c[m] = filled[m]
        out[cy0:cy1, cx0:cx1] = c; allm[cy0:cy1, cx0:cx1] |= m
    return out, allm

for key, frames in boxes.items():
    t, v = key.split('_')
    hv = 'h' if v == 'f' else 'm'
    for i, bxs in frames.items():
        if not bxs: continue
        hi = Image.open(f'{K}/{t}/{hv}{i}.webp'); A = np.asarray(hi.split()[3])
        targets = [(f'{K}/{t}/{v}{i}.jpg', 1.0), (f'{K}/{t}/{hv}{i}.webp', 3.0)]
        if v == 'f' and os.path.exists(f'{K}/{t}/h{i}.jpg'): targets.append((f'{K}/{t}/h{i}.jpg', 2.5))
        for path, s in targets:
            im = Image.open(path); has_a = im.mode == 'RGBA'
            rgb = np.asarray(im.convert('RGB')).copy()
            H, W = rgb.shape[:2]
            g = cv2.resize(A, (W, H), interpolation=cv2.INTER_AREA) > 128
            new, m = process(rgb, g, bxs, s)
            if dry:
                if s == 1.0:
                    Image.fromarray(new).save(f'{dry}/{key}{i}.png')
                continue
            if has_a:
                o = np.dstack([new, np.asarray(im.split()[3])])
                Image.fromarray(o, 'RGBA').save(path, 'WEBP', quality=90, alpha_quality=100, method=6)
            else:
                Image.fromarray(new).save(path, 'JPEG', quality=92)
        print(key, i, len(bxs))
