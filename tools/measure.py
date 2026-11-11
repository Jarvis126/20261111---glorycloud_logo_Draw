"""原稿测量：提取图 1 的亚像素轮廓并做正圆 / 直线分段拟合。

输出 data/original.json：
  contours: 每个色块的闭合轮廓（图像像素坐标，像素左上角为原点，已按 1px 重采样）
  fits:     各分段的拟合结果（圆心、半径、残差）
用法：python3 tools/measure.py
"""
import json
import numpy as np
from PIL import Image
from skimage import measure

SRC = 'assets/bb788e60-c5f2-4d4a-be90-eb94b4e8f728.png'


def load_masks():
    a = np.array(Image.open(SRC).convert('RGBA')).astype(float)
    alpha = a[..., 3] / 255
    g, b = a[..., 1], a[..., 2]
    blue = np.where((b > g) & (alpha > 0), alpha, 0)
    green = np.where((g > b) & (alpha > 0), alpha, 0)
    return blue, green


def contours(mask):
    out = []
    for c in measure.find_contours(np.pad(mask, 1), 0.5):
        c = c - 1 + 0.5  # 像素中心 → 像素边界坐标系
        out.append(np.stack([c[:, 1], c[:, 0]], 1))
    out.sort(key=lambda c: -len(c))
    return out


def resample(c, ds=1.0):
    c = np.vstack([c, c[:1]])
    d = np.hypot(*np.diff(c, axis=0).T)
    s = np.concatenate([[0], np.cumsum(d)])
    t = np.arange(0, s[-1], ds)
    return np.stack([np.interp(t, s, c[:, 0]), np.interp(t, s, c[:, 1])], 1)


def fit_circle(p):
    x, y = p[:, 0], p[:, 1]
    A = np.stack([x, y, np.ones_like(x)], 1)
    sol, *_ = np.linalg.lstsq(A, x * x + y * y, rcond=None)
    cx, cy = sol[0] / 2, sol[1] / 2
    r = np.sqrt(sol[2] + cx * cx + cy * cy)
    for _ in range(50):
        dx, dy = x - cx, y - cy
        d = np.hypot(dx, dy)
        J = np.stack([-dx / d, -dy / d, -np.ones_like(d)], 1)
        step, *_ = np.linalg.lstsq(J, -(d - r), rcond=None)
        cx, cy, r = cx + step[0], cy + step[1], r + step[2]
        if np.abs(step).max() < 1e-9:
            break
    res = np.hypot(x - cx, y - cy) - r
    return dict(cx=cx, cy=cy, r=r, rms=float(np.sqrt(np.mean(res ** 2))), max=float(np.abs(res).max()))


def main():
    blue, green = load_masks()
    shapes = {}
    for name, m in (('cloud', blue), ('g', green)):
        cs = contours(m)
        for i, c in enumerate(cs):
            shapes[f'{name}{i}'] = resample(c)
    out = {
        'source': SRC,
        'size': [1024, 1024],
        'colors': {'primary': '#1CB1C8', 'secondary': '#34C724'},
        'contours': {k: np.round(v, 2).tolist() for k, v in shapes.items()},
    }
    json.dump(out, open('data/original.json', 'w'), ensure_ascii=False)
    for k, v in shapes.items():
        print(k, len(v), 'bbox', v.min(0).round(2), v.max(0).round(2))


if __name__ == '__main__':
    main()
