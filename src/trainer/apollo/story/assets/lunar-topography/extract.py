"""Extract compact, north-up elevation grids from NASA lunar terrain products.

Run with numpy, rasterio and pyproj installed. Pass a directory of local GeoTIFFs
with --local to reproduce an extraction without making HTTP range requests.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
from urllib.request import Request, urlopen

import numpy as np
from pyproj import CRS, Transformer
import rasterio
from rasterio.fill import fillnodata
from rasterio.windows import Window


SITES = {
    11: (0.67416, 23.47314),
    12: (-3.0128, -23.4219),
    14: (-3.64589, -17.47194),
    15: (26.13239, 3.63330),
    16: (-8.9734, 15.5011),
    17: (20.1911, 30.7723),
}
MOON = CRS.from_proj4("+proj=longlat +a=1737400 +b=1737400 +no_defs")
ARCHIVE = (
    "https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0"
    "/LROLRC_2001/DATA/SDP/NAC_DTM"
)
SLDEM = 'https://imbrium.mit.edu/DATA/SLDEM2015/TILES/FLOAT_IMG'


def sample(ds, x, y, half_width, spacing):
    offsets = np.arange(-half_width, half_width + 1, spacing)
    east, south = np.meshgrid(offsets, offsets)
    cols, rows = (~ds.transform) * (x + east, y - south)
    # GDAL's affine transform indexes the upper left corner of each source cell.
    cols -= 0.5
    rows -= 0.5
    left = max(0, int(np.floor(cols.min())))
    top = max(0, int(np.floor(rows.min())))
    right = min(ds.width, int(np.floor(cols.max())) + 2)
    bottom = min(ds.height, int(np.floor(rows.max())) + 2)
    raster = ds.read(1, window=Window(left, top, right - left, bottom - top))
    col = np.clip(np.floor(cols).astype(int) - left, 0, raster.shape[1] - 2)
    row = np.clip(np.floor(rows).astype(int) - top, 0, raster.shape[0] - 2)
    fx, fy = cols % 1, rows % 1
    height = (
        (1 - fy) * ((1 - fx) * raster[row, col] + fx * raster[row, col + 1])
        + fy * ((1 - fx) * raster[row + 1, col] + fx * raster[row + 1, col + 1])
    )
    valid = (
        (cols >= 0) & (cols < ds.width - 1) & (rows >= 0) & (rows < ds.height - 1)
        & np.isfinite(height) & (np.abs(height) < 20_000)
    )
    return height, valid


def sldem_grid(lat, lon, extent=4096, spacing=64):
    """SLDEM2015 floats are little-endian, in kilometers above a 1737.4 km sphere."""
    north = 30 if lat > 0 else 0
    west = 0 if lon >= 0 else 315
    latitude_tile = '00N_30N' if north == 30 else '30S_00S'
    product = f'SLDEM2015_512_{latitude_tile}_{west:03}_{west + 45:03}_FLOAT'
    offsets = np.arange(-extent, extent + 1, spacing)
    east, south = np.meshgrid(offsets, offsets)
    meters_per_degree = np.pi * 1_737_400 / 180
    rows = (north - (lat - south / meters_per_degree)) * 512 - .5
    cols = ((lon % 360 + east / (meters_per_degree * np.cos(np.deg2rad(lat)))) - west) * 512 - .5
    top, bottom = int(np.floor(rows.min())), int(np.floor(rows.max())) + 2
    row_stride = 23_040 * 4
    start, end = top * row_stride, bottom * row_stride - 1
    request = Request(f'{SLDEM}/{product}.IMG', headers={'Range': f'bytes={start}-{end}'})
    with urlopen(request, timeout=25) as response:
        if response.status != 206:
            raise OSError('SLDEM2015 archive did not honor the requested row range')
        raster = np.frombuffer(response.read(), dtype='<f4').reshape(-1, 23_040)
    if len(raster) != bottom - top:
        raise OSError('Incomplete SLDEM2015 row range')
    row, col = np.floor(rows).astype(int) - top, np.floor(cols).astype(int)
    fx, fy = cols % 1, rows % 1
    surface = 1000 * (
        (1 - fy) * ((1 - fx) * raster[row, col] + fx * raster[row, col + 1])
        + fy * ((1 - fx) * raster[row + 1, col] + fx * raster[row + 1, col + 1])
    )
    relief = surface - surface[len(surface) // 2, len(surface) // 2]
    if not np.isfinite(relief).all() or np.max(np.abs(relief)) > 20_000:
        raise ValueError(f'Unexpected SLDEM2015 samples for {product}')
    return product, elevation_grid(relief, spacing)


def elevation_grid(relief, spacing):
    return {"size": len(relief), "metersPerSample": spacing,
            "decimeters": np.rint(relief.flatten() * 10).astype(int).tolist()}


def write_grid(mission, product, lat, lon, local, regional):
    output = {"product": product, "latitude": lat, "longitude": lon, "local": local, "regional": regional}
    destination = Path(__file__).with_name(f"apollo{mission}.json")
    destination.write_text(json.dumps(output, separators=(",", ":")) + "\n")


def extract(mission, local, regional_only):
    lat, lon = SITES[mission]
    if regional_only:
        product, elevation = sldem_grid(lat, lon)
        print(mission, product, f"{min(elevation['decimeters']) / 10:.1f} to {max(elevation['decimeters']) / 10:.1f} m", flush=True)
        write_grid(mission, product, lat, lon, None, elevation)
        return
    name = f"NAC_DTM_APOLLO{mission}" + ("_2M" if mission == 17 else "")
    source = f"/vsicurl/{ARCHIVE}/APOLLO{str(mission)}{'_2M' if mission == 17 else ''}/{name}.TIF"
    if local:
        source = local / f"{name}.TIF"
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".TIF",
                     GDAL_HTTP_TIMEOUT="45", GDAL_HTTP_MAX_RETRY="2"):
        with rasterio.open(source) as ds:
            x, y = Transformer.from_crs(MOON, CRS(ds.crs), always_xy=True).transform(lon, lat)
            local_height, local_valid = sample(ds, x, y, 96, 3)
            broad_height, broad_valid = sample(ds, x, y, 4096, 64)
    origin = local_height[32, 32]
    if not local_valid[32, 32]:
        raise ValueError(f"Apollo {mission} coordinates fall outside the source survey")
    grids = {}
    for key, values, valid, spacing in (
        ("local", local_height, local_valid, 3), ("regional", broad_height, broad_valid, 64),
    ):
        relief = np.where(valid, values - origin, 0).astype(np.float32)
        # Ease survey edges with a short interpolation. The measured coverage remains explicit.
        relief = fillnodata(relief, mask=valid.astype(np.uint8), max_search_distance=5, smoothing_iterations=2)
        grids[key] = elevation_grid(relief, spacing)
        print(mission, key, f"{valid.mean():.0%} coverage", f"{relief.min():.1f} to {relief.max():.1f} m", flush=True)
    write_grid(mission, name, lat, lon, grids['local'], grids['regional'])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("missions", type=int, choices=list(SITES), nargs="*")
    parser.add_argument("--local", type=Path)
    parser.add_argument("--regional-only", action='store_true', help='Use the wider, coarser SLDEM2015 archive')
    args = parser.parse_args()
    with ThreadPoolExecutor(max_workers=4) as executor:
        list(executor.map(lambda mission: extract(mission, args.local, args.regional_only), args.missions or SITES))
