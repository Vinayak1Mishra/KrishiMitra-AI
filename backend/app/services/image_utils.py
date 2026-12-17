"""Image helpers built on Pillow and NumPy, so the server does not need OpenCV."""
import base64
import io

import numpy as np
from PIL import Image, ImageOps


def open_rgb(data: bytes) -> Image.Image:
    """Decode an upload, apply the phone's EXIF rotation, and cap its size."""
    img = Image.open(io.BytesIO(data))
    img = ImageOps.exif_transpose(img).convert("RGB")
    img.thumbnail((1280, 1280))
    return img


def hsv(img: Image.Image):
    """Hue in degrees (0-360), saturation and value in 0-1."""
    a = np.asarray(img.convert("HSV"), dtype=np.float32)
    return a[..., 0] * 360 / 255, a[..., 1] / 255, a[..., 2] / 255


def sharpness(img: Image.Image) -> float:
    """Variance of the Laplacian on a 512px grey copy. Low means blurred."""
    g = img.convert("L")
    g.thumbnail((512, 512))
    a = np.asarray(g, dtype=np.float32)
    lap = a[:-2, 1:-1] + a[2:, 1:-1] + a[1:-1, :-2] + a[1:-1, 2:] - 4 * a[1:-1, 1:-1]
    return float(lap.var())


def data_url(img: Image.Image, max_side: int, quality: int = 82) -> str:
    """Inline JPEG. Serverless instances share no disk, so images travel in the response."""
    out = img.copy()
    out.thumbnail((max_side, max_side))
    buf = io.BytesIO()
    out.save(buf, "JPEG", quality=quality)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
