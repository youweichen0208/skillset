#!/usr/bin/env python3
import copy
import json
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from unittest import mock

SCRIPT_DIR = Path(__file__).resolve().parent
SKILL_DIR = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import render_diagram as rd


class RenderDiagramTests(unittest.TestCase):
    def test_visual_units_and_fit_size(self):
        self.assertAlmostEqual(rd.visual_units("中文"), 2.0)
        self.assertAlmostEqual(rd.visual_units("AB"), 1.12)
        self.assertEqual(rd.fit_size("短标签", 40, 400, minimum=18), 40)
        self.assertEqual(rd.fit_size("这是一段超长的手绘节点标题文本测试", 40, 100, minimum=18), 18)

    def test_normalize_rejects_invalid_specs(self):
        with self.assertRaisesRegex(ValueError, "layout must be"):
            rd.normalize({"layout": "radial", "nodes": [{"label": "A"}]})
        with self.assertRaisesRegex(ValueError, "style must be"):
            rd.normalize({"style": "neon", "nodes": [{"label": "A"}]})
        with self.assertRaisesRegex(ValueError, "provide nodes"):
            rd.normalize({"layout": "horizontal", "nodes": []})
        with self.assertRaisesRegex(ValueError, "node ids must be unique"):
            rd.normalize({"nodes": [{"id": "a", "label": "A"}, {"id": "a", "label": "B"}]})
        with self.assertRaisesRegex(ValueError, "unknown edge endpoint"):
            rd.normalize({
                "nodes": [{"id": "a", "label": "A"}],
                "edges": [{"from": "a", "to": "missing"}],
            })

    def test_color_mode_cycles_non_white_palette_and_preserves_input_spec(self):
        spec = {
            "title": "七步处理链路 <测试> & \"转义\"",
            "layout": "horizontal",
            "style": "color",
            "nodes": [{"id": f"n{i}", "label": f"步骤{i}"} for i in range(7)],
            "footer": "默认配色不应退化为纯白",
        }
        snapshot = copy.deepcopy(spec)
        svg_text = rd.render(spec)

        self.assertEqual(spec, snapshot, "render() must not mutate caller spec in place")
        root = ET.fromstring(svg_text)
        self.assertTrue(root.tag.endswith("svg"))
        _, _, nodes, _, _ = rd.normalize(copy.deepcopy(spec))
        self.assertEqual(nodes[6]["color"], "blue")
        self.assertNotIn(rd.PALETTE["white"], [rd.PALETTE[n["color"]] for n in nodes])

    def test_all_layouts_and_styles_produce_well_formed_svg(self):
        cases = [
            {
                "title": "横向流程",
                "layout": "horizontal",
                "style": "color",
                "nodes": [{"id": "a", "label": "输入"}, {"id": "b", "label": "处理"}, {"id": "c", "label": "输出"}],
                "edges": [
                    {"from": "a", "to": "b"},
                    {"from": "b", "to": "c"},
                    {"from": "c", "to": "a", "curve": 1, "dashed": True, "label": "重试"},
                ],
            },
            {
                "title": "纵向点阵",
                "layout": "vertical",
                "style": "minimal",
                "nodes": [{"id": "a", "label": "提出假设"}, {"id": "b", "label": "验证收敛", "shape": "ellipse"}],
            },
            {
                "title": "分层摘要",
                "layout": "layers",
                "style": "color",
                "nodes": [
                    {"id": "l1", "label": "L1", "detail": "核心结论"},
                    {"id": "l2", "label": "L2", "detail": "详细链路\n异常回退"},
                ],
            },
            {
                "title": "系统架构",
                "layout": "architecture",
                "style": "color",
                "rows": [
                    {"label": "接入层", "color": "blue", "nodes": [{"id": "gw", "label": "网关"}]},
                    {"label": "数据层", "color": "green", "nodes": [{"id": "db", "label": "主库", "shape": "database"}]},
                ],
                "edges": [{"from": "gw", "to": "db"}],
            },
        ]
        for spec in cases:
            with self.subTest(layout=spec["layout"], style=spec["style"]):
                original = copy.deepcopy(spec)
                svg = rd.render(spec)
                self.assertEqual(spec, original)
                root = ET.fromstring(svg)
                self.assertEqual(root.attrib["role"], "img")

    def test_bundled_examples_render_to_valid_svg(self):
        example_files = sorted((SKILL_DIR / "examples").glob("*.json"))
        self.assertGreaterEqual(len(example_files), 4)
        for example in example_files:
            with self.subTest(example=example.name):
                spec = json.loads(example.read_text(encoding="utf-8"))
                svg = rd.render(spec)
                root = ET.fromstring(svg)
                self.assertTrue(root.tag.endswith("svg"))

    def test_export_png_converter_priority_and_missing_error(self):
        svg_path = Path("/tmp/demo.svg")
        png_path = Path("/tmp/demo.png")

        with mock.patch.object(rd.shutil, "which", side_effect=lambda name: "/usr/bin/rsvg-convert" if name == "rsvg-convert" else None), \
             mock.patch.object(rd.subprocess, "run") as run_mock:
            rd.export_png(svg_path, png_path, 1600)
            run_mock.assert_called_once_with(
                ["rsvg-convert", "-w", "1600", "-o", str(png_path), str(svg_path)],
                check=True,
            )

        with mock.patch.object(rd.shutil, "which", side_effect=lambda name: "/usr/bin/sips" if name == "sips" else None), \
             mock.patch.object(rd.subprocess, "run") as run_mock:
            rd.export_png(svg_path, png_path, 1200)
            self.assertEqual(run_mock.call_args[0][0][0], "sips")

        with mock.patch.object(rd.shutil, "which", return_value=None):
            with self.assertRaisesRegex(RuntimeError, "PNG export needs"):
                rd.export_png(svg_path, png_path, 1200)

    def test_cli_generates_svg_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_svg = Path(tmp) / "out.svg"
            sample = SKILL_DIR / "examples/flow.json"
            proc = subprocess.run(
                [sys.executable, str(SCRIPT_DIR / "render_diagram.py"), str(sample), "-o", str(out_svg)],
                capture_output=True,
                text=True,
                check=True,
            )
            self.assertTrue(out_svg.is_file())
            self.assertIn(str(out_svg.resolve()), proc.stdout)
            ET.fromstring(out_svg.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
