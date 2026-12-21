#!/usr/bin/env python3
"""Render editable, hand-drawn Chinese flowcharts and architecture diagrams as SVG."""

import argparse
import copy
import json
import math
import random
import shutil
import subprocess
import unicodedata
from pathlib import Path
from xml.sax.saxutils import escape

PALETTE = {
    "blue": "#DDF0F8",
    "green": "#DDF2E7",
    "orange": "#FBE2D1",
    "purple": "#E9DFF2",
    "yellow": "#F7EDCF",
    "pink": "#F6DFE4",
    "white": "#FFFEFB",
}
INK = "#171716"
PAPER = "#FAF7F2"
ACCENT = "#EF8878"
TEAL = "#286777"
BODY_FONT = '"HanziPen SC", "翩翩体-简", "Wawati SC", "Yuanti SC", "Kaiti SC", "PingFang SC", cursive'
TITLE_FONT = '"HanziPen SC", "翩翩体-简", "Yuanti SC", "圆体-简", "Wawati SC", "PingFang SC", cursive'


def fmt(value):
    return f"{value:.1f}".rstrip("0").rstrip(".")


def visual_units(value):
    total = 0.0
    for char in str(value):
        if char == "\n":
            continue
        total += 1.0 if unicodedata.east_asian_width(char) in "WFA" else 0.56
    return total


def fit_size(value, preferred, max_width, minimum=18):
    units = max(visual_units(value), 1)
    return max(minimum, min(preferred, max_width / units))


class SVG:
    def __init__(self):
        self.parts = []

    def add(self, value):
        self.parts.append(value)

    def path(self, d, stroke=INK, width=4, fill="none", dashed=False, opacity=1):
        dash = ' stroke-dasharray="11 9"' if dashed else ""
        self.add(
            f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" '
            f'stroke-linecap="round" stroke-linejoin="round" opacity="{opacity}"{dash}/>'
        )

    def text(self, x, y, value, size, font, anchor="middle", weight=500, fill=INK, rotate=0):
        transform = f' transform="rotate({fmt(rotate)} {fmt(x)} {fmt(y)})"' if rotate else ""
        self.add(
            f'<text x="{fmt(x)}" y="{fmt(y)}" text-anchor="{anchor}" fill="{fill}" '
            f'font-family={quote_attr(font)} font-size="{fmt(size)}" font-weight="{weight}" '
            f'letter-spacing="0.6"{transform}>{escape(str(value))}</text>'
        )


def quote_attr(value):
    return '"' + escape(str(value), {'"': "&quot;"}) + '"'


def rng_for(*values):
    return random.Random("|".join(map(str, values)))


def rough_box(x, y, w, h, radius, seed):
    rnd = rng_for(seed)
    j = lambda amount=2.4: rnd.uniform(-amount, amount)
    x0, y0, x1, y1 = x, y, x + w, y + h
    r = min(radius, w / 3, h / 3)
    return " ".join([
        f"M {fmt(x0+r)} {fmt(y0+j())}",
        f"L {fmt(x1-r)} {fmt(y0+j())}",
        f"Q {fmt(x1+j())} {fmt(y0+j())} {fmt(x1+j())} {fmt(y0+r)}",
        f"L {fmt(x1+j())} {fmt(y1-r)}",
        f"Q {fmt(x1+j())} {fmt(y1+j())} {fmt(x1-r)} {fmt(y1+j())}",
        f"L {fmt(x0+r)} {fmt(y1+j())}",
        f"Q {fmt(x0+j())} {fmt(y1+j())} {fmt(x0+j())} {fmt(y1-r)}",
        f"L {fmt(x0+j())} {fmt(y0+r)}",
        f"Q {fmt(x0+j())} {fmt(y0+j())} {fmt(x0+r)} {fmt(y0+j())} Z",
    ])


def rough_ellipse(cx, cy, w, h, seed):
    rnd = rng_for(seed)
    j = lambda: rnd.uniform(-2.2, 2.2)
    x0, x1 = cx - w / 2, cx + w / 2
    y0, y1 = cy - h / 2, cy + h / 2
    k = 0.5523
    return " ".join([
        f"M {fmt(cx)} {fmt(y0+j())}",
        f"C {fmt(cx+w*k/2)} {fmt(y0+j())} {fmt(x1+j())} {fmt(cy-h*k/2)} {fmt(x1+j())} {fmt(cy)}",
        f"C {fmt(x1+j())} {fmt(cy+h*k/2)} {fmt(cx+w*k/2)} {fmt(y1+j())} {fmt(cx)} {fmt(y1+j())}",
        f"C {fmt(cx-w*k/2)} {fmt(y1+j())} {fmt(x0+j())} {fmt(cy+h*k/2)} {fmt(x0+j())} {fmt(cy)}",
        f"C {fmt(x0+j())} {fmt(cy-h*k/2)} {fmt(cx-w*k/2)} {fmt(y0+j())} {fmt(cx)} {fmt(y0+j())} Z",
    ])


def database_path(x, y, w, h, seed):
    rnd = rng_for(seed)
    j = lambda: rnd.uniform(-1.6, 1.6)
    return " ".join([
        f"M {fmt(x)} {fmt(y+16)} C {fmt(x)} {fmt(y-5)} {fmt(x+w)} {fmt(y-5)} {fmt(x+w)} {fmt(y+16)}",
        f"L {fmt(x+w+j())} {fmt(y+h-16)} C {fmt(x+w)} {fmt(y+h+5)} {fmt(x)} {fmt(y+h+5)} {fmt(x+j())} {fmt(y+h-16)} Z",
        f"M {fmt(x)} {fmt(y+16)} C {fmt(x)} {fmt(y+37)} {fmt(x+w)} {fmt(y+37)} {fmt(x+w)} {fmt(y+16)}",
    ])


def emphasis(svg, x, y, align="center", title_width=0):
    if align == "center":
        sides = [(-1, x-title_width/2-35), (1, x+title_width/2+35)]
    else:
        sides = [(1, x+35)]
    for direction, base in sides:
        for index, angle in enumerate((-50, -10, 32)):
            radians = math.radians(angle)
            start_x = base + direction * (index * 3)
            start_y = y + (index - 1) * 22
            end_x = start_x + direction * 28 * math.cos(radians)
            end_y = start_y + 28 * math.sin(radians)
            svg.path(f"M {fmt(start_x)} {fmt(start_y)} L {fmt(end_x)} {fmt(end_y)}", width=4)


def normalize(spec):
    layout = spec.get("layout", "horizontal")
    if layout not in {"horizontal", "vertical", "layers", "architecture"}:
        raise ValueError("layout must be horizontal, vertical, layers, or architecture")
    style = spec.get("style", "color")
    if style not in {"color", "minimal"}:
        raise ValueError("style must be color or minimal")
    nodes = [dict(node) for node in spec.get("nodes", [])]
    rows = spec.get("rows", [])
    if layout == "architecture":
        for row_index, row in enumerate(rows):
            for node_index, raw in enumerate(row.get("nodes", [])):
                node = dict(raw) if isinstance(raw, dict) else {"label": str(raw)}
                node.setdefault("id", f"r{row_index}n{node_index}")
                node["_row"] = row_index
                nodes.append(node)
    if not nodes:
        raise ValueError("provide nodes, or rows containing nodes")
    ids = [str(node.get("id", f"node{index}")) for index, node in enumerate(nodes)]
    if len(ids) != len(set(ids)):
        raise ValueError("node ids must be unique")
    color_names = [name for name in PALETTE if name != "white"]
    for index, (node, node_id) in enumerate(zip(nodes, ids)):
        node["id"] = node_id
        node.setdefault("label", node_id)
        if style == "minimal":
            node.setdefault("shape", "text")
        node.setdefault("shape", "box")
        node.setdefault("color", "white" if style == "minimal" else color_names[index % len(color_names)])
    by_id = {node["id"]: node for node in nodes}
    edges = [dict(edge) for edge in spec.get("edges", [])]
    if not edges and spec.get("auto_connect", layout in {"horizontal", "vertical"}):
        source_nodes = [node for node in nodes if "_row" not in node]
        edges = [{"from": a["id"], "to": b["id"]} for a, b in zip(source_nodes, source_nodes[1:])]
    for edge in edges:
        if edge.get("from") not in by_id or edge.get("to") not in by_id:
            raise ValueError(f"unknown edge endpoint: {edge}")
    return layout, style, nodes, by_id, edges


def place_nodes(spec, layout, nodes, width, height):
    explicit = {node["id"]: set(node) for node in nodes}
    top = 230 if spec.get("title") else 80
    bottom = 125 if spec.get("footer") else 65
    if layout == "horizontal":
        count = len(nodes)
        gap = min(48, max(24, 240 / max(count, 1)))
        margin = 65
        node_w = min(250, (width - margin * 2 - gap * (count - 1)) / count)
        node_h = 155
        total = node_w * count + gap * (count - 1)
        start_x = (width - total) / 2
        y = (top + height - bottom - node_h) / 2
        for index, node in enumerate(nodes):
            node.update(x=start_x + index * (node_w + gap), y=y, w=node_w, h=node_h)
    elif layout == "vertical":
        node_h = 96 if spec.get("style") == "minimal" else 130
        gap = 64
        node_w = min(620, width * 0.64)
        for index, node in enumerate(nodes):
            node.update(x=(width-node_w)/2, y=top + index * (node_h+gap), w=node_w, h=node_h)
    elif layout == "layers":
        node_h, gap = 130, 20
        center = width * 0.45
        for index, node in enumerate(nodes):
            node_w = min(width * 0.64, width * 0.27 + index * width * 0.085)
            node.update(x=center-node_w/2, y=top + index * (node_h+gap), w=node_w, h=node_h)
    else:
        rows = spec.get("rows", [])
        label_width = 180
        gap = 24
        for row_index, row in enumerate(rows):
            row_nodes = [node for node in nodes if node.get("_row") == row_index]
            if not row_nodes:
                continue
            content_x = 235
            available = width - content_x - 65
            node_w = min(265, (available - gap * (len(row_nodes)-1)) / len(row_nodes))
            node_h = 112
            y = top + row_index * 180 + 28
            row.update(_x=55, _y=y-28, _w=width-110, _h=168, _label_width=label_width)
            for index, node in enumerate(row_nodes):
                node.update(x=content_x + index * (node_w+gap), y=y, w=node_w, h=node_h)
    for node in nodes:
        for key in ("x", "y", "w", "h"):
            if key in node:
                node[key] = float(node[key])
        if "w" in explicit[node["id"]] and "x" not in explicit[node["id"]] and layout in {"vertical", "layers"}:
            node["x"] = (width - node["w"]) / 2


def dimensions(spec, layout, nodes):
    default_width = 1200 if layout == "vertical" else 1600
    width = int(spec.get("width", default_width))
    if spec.get("height"):
        height = int(spec["height"])
    elif layout in {"horizontal"}:
        height = 900
    else:
        top = 230 if spec.get("title") else 80
        bottom = 125 if spec.get("footer") else 65
        if layout == "vertical":
            step = (96 if spec.get("style") == "minimal" else 130) + 64
            height = top + len(nodes) * step + bottom
        elif layout == "layers":
            height = top + len(nodes) * 150 + bottom
        else:
            height = top + len(spec.get("rows", [])) * 180 + bottom
        height = max(650, height)
    return width, height


def anchors(source, target):
    sx, sy = source["x"] + source["w"]/2, source["y"] + source["h"]/2
    tx, ty = target["x"] + target["w"]/2, target["y"] + target["h"]/2
    dx, dy = tx-sx, ty-sy
    crosses_rows = "_row" in source and "_row" in target and source["_row"] != target["_row"]
    if not crosses_rows and abs(dx) > abs(dy):
        if dx >= 0:
            return (source["x"]+source["w"]+6, sy), (target["x"]-8, ty)
        return (source["x"]-6, sy), (target["x"]+target["w"]+8, ty)
    if dy >= 0:
        return (sx, source["y"]+source["h"]+6), (tx, target["y"]-8)
    return (sx, source["y"]-6), (tx, target["y"]+target["h"]+8)


def render_edge(svg, edge, source, target, body_font, index):
    curve = float(edge.get("curve", 0))
    if curve:
        source_cx = source["x"] + source["w"]/2
        source_cy = source["y"] + source["h"]/2
        target_cx = target["x"] + target["w"]/2
        target_cy = target["y"] + target["h"]/2
        center_dx, center_dy = target_cx-source_cx, target_cy-source_cy
        if abs(center_dx) > abs(center_dy):
            above = center_dx * curve < 0
            start = (source_cx, source["y"]-8 if above else source["y"]+source["h"]+6)
            end = (target_cx, target["y"]-8 if above else target["y"]+target["h"]+6)
        else:
            left = -center_dy * curve < 0
            start = (source["x"]-6 if left else source["x"]+source["w"]+6, source_cy)
            end = (target["x"]-8 if left else target["x"]+target["w"]+8, target_cy)
    else:
        start, end = anchors(source, target)
    sx, sy = start
    tx, ty = end
    dx, dy = tx-sx, ty-sy
    length = max(math.hypot(dx, dy), 1)
    bend = curve * min(360, length * 0.9)
    cx = (sx+tx)/2 - dy/length*bend
    cy = (sy+ty)/2 + dx/length*bend
    if not curve:
        rnd = rng_for("edge", index)
        cx += rnd.uniform(-3, 3)
        cy += rnd.uniform(-3, 3)
    color = edge.get("stroke", INK)
    width = float(edge.get("stroke_width", 4))
    svg.path(
        f"M {fmt(sx)} {fmt(sy)} Q {fmt(cx)} {fmt(cy)} {fmt(tx)} {fmt(ty)}",
        stroke=color, width=width, dashed=bool(edge.get("dashed")),
    )
    if edge.get("arrow", True):
        vx, vy = tx-cx, ty-cy
        size = math.hypot(vx, vy) or 1
        ux, uy = vx/size, vy/size
        arrow_size = 23
        px, py = -uy, ux
        left = (tx-ux*arrow_size+px*arrow_size*.55, ty-uy*arrow_size+py*arrow_size*.55)
        right = (tx-ux*arrow_size-px*arrow_size*.55, ty-uy*arrow_size-py*arrow_size*.55)
        svg.path(f"M {fmt(left[0])} {fmt(left[1])} L {fmt(tx)} {fmt(ty)} L {fmt(right[0])} {fmt(right[1])}", stroke=color, width=width)
    if edge.get("label"):
        lx = .25*sx + .5*cx + .25*tx
        ly = .25*sy + .5*cy + .25*ty - 16
        size = fit_size(edge["label"], 29, 220)
        svg.text(lx, ly, edge["label"], size, body_font, weight=500)


def render_node(svg, node, spec, body_font, index):
    x, y, w, h = (node[key] for key in ("x", "y", "w", "h"))
    shape = node.get("shape", "box")
    style = spec.get("style", "color")
    color = node.get("color", "blue")
    fill = PALETTE.get(color, color)
    stroke = node.get("stroke", TEAL if style == "minimal" and shape == "ellipse" else INK)
    if shape == "box":
        svg.path(rough_box(x, y, w, h, 34, node["id"]), stroke=stroke, fill=fill)
    elif shape == "ellipse":
        svg.path(rough_ellipse(x+w/2, y+h/2, w, h, node["id"]), stroke=stroke, fill=fill)
    elif shape == "database":
        svg.path(database_path(x, y, w, h, node["id"]), stroke=stroke, fill=fill)
    elif shape != "text":
        raise ValueError(f"unsupported shape: {shape}")
    rotate = float(node.get("rotate", rng_for("rotation", node["id"]).uniform(-.65, .65)))
    if spec.get("layout") == "layers" and node.get("detail"):
        size = fit_size(node["label"], 45, w-50)
        svg.text(x+w/2, y+h/2+size*.34, node["label"], size, body_font, rotate=rotate)
        detail_x = x+w+48
        lines = str(node["detail"]).split("\n")
        for line_index, line in enumerate(lines):
            detail_size = fit_size(line, 29, max(150, svg_width(spec)-detail_x-45))
            svg.text(detail_x, y+h/2-5+line_index*38, line, detail_size, body_font, anchor="start")
        return
    detail = node.get("detail")
    if detail:
        label_size = fit_size(node["label"], 38 if h >= 110 else 34, w-38)
        detail_size = fit_size(detail, 25, w-34)
        svg.text(x+w/2, y+h*.43, node["label"], label_size, body_font, rotate=rotate)
        svg.text(x+w/2, y+h*.75, detail, detail_size, body_font, weight=400)
    else:
        preferred = 40 if shape != "text" else (43 if style == "minimal" else 40)
        size = fit_size(node["label"], preferred, w-24)
        svg.text(x+w/2, y+h/2+size*.34, node["label"], size, body_font, rotate=rotate)


def svg_width(spec):
    return int(spec.get("width", 1200 if spec.get("layout") == "vertical" else 1600))


def render(spec):
    working = copy.deepcopy(spec)
    layout, style, nodes, by_id, edges = normalize(working)
    working["layout"], working["style"] = layout, style
    width, height = dimensions(working, layout, nodes)
    working["width"], working["height"] = width, height
    place_nodes(working, layout, nodes, width, height)
    body_font = working.get("font_family", BODY_FONT)
    title_font = working.get("title_font_family", TITLE_FONT)
    svg = SVG()
    svg.add(f'<rect width="{width}" height="{height}" fill="{working.get("background", PAPER)}"/>')
    if style == "minimal" or working.get("dots"):
        for dot_y in range(3, height, 44):
            for dot_x in range(3, width, 44):
                svg.add(f'<circle cx="{dot_x}" cy="{dot_y}" r="1.6" fill="#AEB9BC" opacity="0.55"/>')
    if layout == "architecture":
        for index, row in enumerate(working.get("rows", [])):
            if "_x" not in row:
                continue
            color = PALETTE.get(row.get("color", "white"), row.get("color", PALETTE["white"]))
            svg.path(rough_box(row["_x"], row["_y"], row["_w"], row["_h"], 28, f"row{index}"), fill=color, width=3, opacity=.8)
            label_size = fit_size(row.get("label", ""), 34, row["_label_width"]-35)
            svg.text(row["_x"]+25, row["_y"]+93, row.get("label", ""), label_size, body_font, anchor="start")
    for index, edge in enumerate(edges):
        render_edge(svg, edge, by_id[edge["from"]], by_id[edge["to"]], body_font, index)
    for index, node in enumerate(nodes):
        render_node(svg, node, working, body_font, index)
    if working.get("title"):
        align = working.get("title_align", "left" if layout in {"horizontal", "architecture"} else "center")
        size = fit_size(working["title"], working.get("title_size", 66), width-200, minimum=30)
        x = 75 if align == "left" else width/2
        anchor = "start" if align == "left" else "middle"
        svg.text(x, 135, working["title"], size, title_font, anchor=anchor, weight=700)
        if working.get("title_emphasis", False):
            title_width = visual_units(working["title"]) * size
            emphasis(svg, x, 105, align, title_width)
    if working.get("footer"):
        size = fit_size(working["footer"], 42, width-150, minimum=24)
        svg.text(width/2, height-60, working["footer"], size, body_font, weight=500)
    raw_description = str(working.get("description", working.get("title", "Hand-drawn diagram")))
    description = escape(raw_description)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-label={quote_attr(raw_description)}>
<title>{description}</title>
{chr(10).join(svg.parts)}
</svg>
'''


def export_png(svg_path, png_path, width):
    if shutil.which("rsvg-convert"):
        subprocess.run(["rsvg-convert", "-w", str(width), "-o", str(png_path), str(svg_path)], check=True)
    elif shutil.which("magick"):
        subprocess.run(["magick", "-background", "white", str(svg_path), str(png_path)], check=True)
    elif shutil.which("sips"):
        subprocess.run(["sips", "-s", "format", "png", str(svg_path), "--out", str(png_path)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        raise RuntimeError("PNG export needs rsvg-convert, ImageMagick, or macOS sips")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="diagram JSON file")
    parser.add_argument("-o", "--output", type=Path, help="output SVG path")
    parser.add_argument("--png", action="store_true", help="also export a PNG when a local converter is available")
    parser.add_argument("--font", help="override the body font-family stack")
    parser.add_argument("--title-font", help="override the title font-family stack")
    parser.add_argument("--style", choices=["color", "minimal"], help="override the JSON style")
    args = parser.parse_args()
    spec = json.loads(args.input.read_text(encoding="utf-8"))
    if args.font:
        spec["font_family"] = args.font
    if args.title_font:
        spec["title_font_family"] = args.title_font
    if args.style:
        spec["style"] = args.style
    output = args.output or args.input.with_suffix(".svg")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(render(spec), encoding="utf-8")
    print(output.resolve())
    if args.png:
        png_path = output.with_suffix(".png")
        export_png(output, png_path, int(spec.get("width", 1200 if spec.get("layout") == "vertical" else 1600)))
        print(png_path.resolve())


if __name__ == "__main__":
    main()
