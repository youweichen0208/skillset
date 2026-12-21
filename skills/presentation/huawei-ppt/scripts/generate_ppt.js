#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const { createPrimitives } = require('./lib/primitives');
const { renderProSlide } = require('./lib/pro-layouts');
const { validateProSlides } = require('./lib/validation');

const C = {
  red: 'C7000B',
  redDark: 'A80009',
  dark: '202124',
  gray: '666A70',
  mid: '9AA0A6',
  line: 'DDE0E3',
  light: 'F5F6F7',
  white: 'FFFFFF',
};
const FONT = 'PingFang SC';
const SLIDE_W = 13.333;
const SLIDE_H = 7.5;
const LOGO_PATH = path.join(__dirname, '../assets/huawei-logo.png');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function text(slide, value, options = {}) {
  slide.addText(String(value ?? ''), {
    fontFace: FONT,
    margin: 0,
    color: C.dark,
    breakLine: false,
    fit: 'shrink',
    valign: 'mid',
    ...options,
  });
}

function rect(slide, x, y, w, h, color, extra = {}) {
  slide.addShape(slide._presentation.ShapeType.rect, {
    x, y, w, h,
    fill: { color },
    line: { color, transparency: 100 },
    ...extra,
  });
}

function line(slide, x, y, w, color = C.line, width = 1) {
  slide.addShape(slide._presentation.ShapeType.line, {
    x, y, w, h: 0,
    line: { color, width },
  });
}

function brand(slide, meta, color = C.red, x = 11.15, y = 0.43) {
  if (color === C.red && fs.existsSync(LOGO_PATH)) {
    slide.addImage({ path: LOGO_PATH, x, y: y - 0.04, w: 1.5, h: 0.34 });
    return;
  }
  text(slide, meta.brand || 'HUAWEI', {
    x, y, w: 1.5, h: 0.3,
    fontSize: 13,
    bold: true,
    color,
    align: 'right',
    charSpacing: 1.2,
  });
}

function footer(slide, meta, number) {
  line(slide, 0.65, 7.05, 12.03, C.line, 0.7);
  text(slide, meta.footer || meta.title || '技术汇报', {
    x: 0.65, y: 7.12, w: 7.5, h: 0.18,
    fontSize: 8.5, color: C.mid,
  });
  text(slide, String(number).padStart(2, '0'), {
    x: 11.85, y: 7.1, w: 0.8, h: 0.2,
    fontSize: 9, color: C.gray, align: 'right',
  });
}

function header(slide, slideSpec, meta, number) {
  slide.background = { color: C.white };
  brand(slide, meta);
  if (slideSpec.kicker) {
    text(slide, slideSpec.kicker, {
      x: 0.65, y: 0.32, w: 4.5, h: 0.22,
      fontSize: 9, color: C.red, bold: true, charSpacing: 1.2,
    });
  }
  text(slide, slideSpec.title, {
    x: 0.65, y: 0.62, w: 10.8, h: 0.48,
    fontSize: 27, bold: true,
  });
  rect(slide, 0.65, 1.24, 0.58, 0.055, C.red);
  if (slideSpec.subtitle) {
    text(slide, slideSpec.subtitle, {
      x: 1.4, y: 1.15, w: 10.4, h: 0.24,
      fontSize: 11, color: C.gray,
    });
  }
  footer(slide, meta, number);
}

function bulletList(slide, items, x, y, w, options = {}) {
  const fontSize = options.fontSize || 17;
  const rowH = options.rowH || 0.72;
  const color = options.color || C.dark;
  items.forEach((item, index) => {
    const value = typeof item === 'string' ? item : item.text;
    const detail = typeof item === 'object' ? item.detail : null;
    rect(slide, x, y + index * rowH + 0.13, 0.075, 0.075, C.red);
    text(slide, value, {
      x: x + 0.22, y: y + index * rowH, w: w - 0.22, h: detail ? 0.28 : 0.42,
      fontSize, bold: Boolean(detail), color,
    });
    if (detail) {
      text(slide, detail, {
        x: x + 0.22, y: y + index * rowH + 0.34, w: w - 0.22, h: 0.28,
        fontSize: fontSize - 4, color: options.detailColor || C.gray,
      });
    }
  });
}

function notesPanel(slide, notes, title = '图解说明') {
  const items = notes || [];
  rect(slide, 9.55, 1.55, 3.02, 4.95, C.light);
  rect(slide, 9.55, 1.55, 3.02, 0.065, C.red);
  text(slide, title, {
    x: 9.85, y: 1.88, w: 2.4, h: 0.35,
    fontSize: 14, bold: true, color: C.red,
  });
  const rowH = Math.min(1.08, 3.85 / Math.max(items.length, 1));
  items.forEach((raw, index) => {
    const item = typeof raw === 'string' ? { text: raw } : raw;
    const y = 2.48 + index * rowH;
    text(slide, String(index + 1).padStart(2, '0'), {
      x: 9.85, y, w: 0.35, h: 0.24,
      fontSize: 10, bold: true, color: C.red,
    });
    text(slide, item.text, {
      x: 10.3, y: y - 0.02, w: 1.95, h: 0.32,
      fontSize: 12, bold: true,
    });
    if (item.detail) {
      text(slide, item.detail, {
        x: 10.3, y: y + 0.34, w: 1.92, h: 0.55,
        fontSize: 9.5, color: C.gray, breakLine: true, valign: 'top',
      });
    }
  });
}

function arrow(slide, x, y, w, h = 0, color = C.red) {
  slide.addShape(slide._presentation.ShapeType.line, {
    x, y, w, h,
    line: { color, width: 1.5, endArrowType: 'triangle' },
  });
}

function cover(slide, spec, meta) {
  slide.background = { color: C.white };
  rect(slide, 0, 0, 5.05, SLIDE_H, C.red);
  rect(slide, 4.94, 0, 0.11, SLIDE_H, C.redDark);
  brand(slide, meta, C.white, 0.65, 0.52);
  brand(slide, meta, C.red, 10.85, 0.52);
  text(slide, spec.kicker || 'TECHNICAL PRESENTATION', {
    x: 0.65, y: 1.47, w: 3.8, h: 0.26,
    fontSize: 10, color: C.white, charSpacing: 1.5, bold: true,
  });
  text(slide, spec.title, {
    x: 0.65, y: 2.0, w: 3.85, h: 1.6,
    fontSize: 34, color: C.white, bold: true,
    valign: 'top', breakLine: true,
  });
  rect(slide, 0.65, 3.87, 0.65, 0.06, C.white);
  text(slide, spec.subtitle || '', {
    x: 0.65, y: 4.15, w: 3.8, h: 0.85,
    fontSize: 16, color: C.white, breakLine: true, valign: 'top',
  });
  const attribution = [spec.author || meta.author, spec.date || meta.date].filter(Boolean).join('  ·  ');
  text(slide, attribution, {
    x: 0.65, y: 6.65, w: 3.9, h: 0.28,
    fontSize: 10.5, color: C.white,
  });

  rect(slide, 6.05, 1.32, 0.72, 0.09, C.red);
  text(slide, spec.keyword || '技术 · 场景 · 价值', {
    x: 6.05, y: 2.03, w: 6.1, h: 0.75,
    fontSize: 30, bold: true, color: C.dark,
  });
  text(slide, spec.statement || spec.subtitle || '', {
    x: 6.05, y: 3.0, w: 5.55, h: 1.2,
    fontSize: 18, color: C.gray, breakLine: true, valign: 'top',
  });
  line(slide, 6.05, 5.62, 5.95, C.line, 1);
  text(slide, spec.cover_note || '以终为始 · 聚焦价值 · 稳步落地', {
    x: 6.05, y: 5.85, w: 5.8, h: 0.35,
    fontSize: 12, color: C.red, bold: true,
  });
  text(slide, meta.date || '', {
    x: 10.4, y: 6.65, w: 1.55, h: 0.3,
    fontSize: 11, color: C.mid, align: 'right',
  });
}

function agenda(slide, spec, meta, number) {
  header(slide, spec, meta, number);
  const items = spec.items || [];
  const startY = 1.62;
  const available = 5.08;
  const rowH = Math.min(1.05, available / Math.max(items.length, 1));
  items.forEach((raw, index) => {
    const item = typeof raw === 'string' ? { title: raw } : raw;
    const y = startY + index * rowH;
    text(slide, String(index + 1).padStart(2, '0'), {
      x: 0.72, y, w: 0.75, h: 0.42,
      fontSize: 22, bold: true, color: C.red,
    });
    text(slide, item.title, {
      x: 1.72, y: y + 0.01, w: 4.1, h: 0.38,
      fontSize: 20, bold: true,
    });
    if (item.detail) {
      text(slide, item.detail, {
        x: 6.05, y: y + 0.05, w: 5.9, h: 0.32,
        fontSize: 12, color: C.gray,
      });
    }
    if (index < items.length - 1) line(slide, 1.72, y + rowH - 0.18, 10.3, C.line, 0.7);
  });
}

function section(slide, spec, meta, number) {
  slide.background = { color: C.red };
  brand(slide, meta, C.white);
  text(slide, String(spec.number || number).padStart(2, '0'), {
    x: 0.72, y: 1.15, w: 2.4, h: 1.15,
    fontSize: 68, bold: true, color: C.white,
  });
  rect(slide, 0.78, 2.62, 0.72, 0.07, C.white);
  text(slide, spec.title, {
    x: 0.75, y: 3.03, w: 10.9, h: 0.75,
    fontSize: 34, bold: true, color: C.white,
  });
  text(slide, spec.subtitle || '', {
    x: 0.78, y: 4.05, w: 9.8, h: 0.72,
    fontSize: 17, color: C.white, breakLine: true,
  });
  text(slide, String(number).padStart(2, '0'), {
    x: 11.75, y: 6.85, w: 0.85, h: 0.25,
    fontSize: 10, color: C.white, align: 'right',
  });
}

function content(slide, spec, meta, number) {
  header(slide, spec, meta, number);
  const hasHighlight = Boolean(spec.highlight);
  bulletList(slide, spec.bullets || [], 0.82, 1.72, hasHighlight ? 7.2 : 11.4, {
    fontSize: spec.bullets && spec.bullets.length > 5 ? 15 : 17,
    rowH: spec.bullets && spec.bullets.length > 5 ? 0.72 : 0.86,
  });
  if (hasHighlight) {
    const h = spec.highlight;
    rect(slide, 8.75, 1.75, 3.55, 3.85, C.light);
    rect(slide, 8.75, 1.75, 3.55, 0.08, C.red);
    text(slide, h.value || '', {
      x: 9.08, y: 2.3, w: 2.9, h: 0.8,
      fontSize: 34, bold: true, color: C.red,
    });
    text(slide, h.label || '', {
      x: 9.08, y: 3.25, w: 2.85, h: 0.58,
      fontSize: 18, bold: true,
    });
    text(slide, h.note || '', {
      x: 9.08, y: 4.15, w: 2.75, h: 0.85,
      fontSize: 12, color: C.gray, breakLine: true, valign: 'top',
    });
  }
  if (spec.summary) {
    rect(slide, 0.75, 5.98, 11.75, 0.58, C.light);
    text(slide, spec.summary, {
      x: 1.0, y: 6.1, w: 11.2, h: 0.3,
      fontSize: 13, color: C.red, bold: true,
    });
  }
}

function twoColumn(slide, spec, meta, number) {
  header(slide, spec, meta, number);
  const columns = [
    { title: spec.leftTitle, bullets: spec.leftBullets || [] },
    { title: spec.rightTitle, bullets: spec.rightBullets || [] },
  ];
  columns.forEach((column, index) => {
    const x = 0.72 + index * 6.1;
    rect(slide, x, 1.65, 5.75, 4.85, C.light);
    rect(slide, x, 1.65, 5.75, 0.075, C.red);
    text(slide, column.title || '', {
      x: x + 0.32, y: 2.0, w: 5.1, h: 0.45,
      fontSize: 20, bold: true, color: C.red,
    });
    bulletList(slide, column.bullets, x + 0.34, 2.78, 5.0, {
      fontSize: 15, rowH: 0.78,
    });
  });
}

function metrics(slide, spec, meta, number) {
  header(slide, spec, meta, number);
  const items = spec.items || [];
  assert(items.length >= 2 && items.length <= 4, 'metrics requires 2–4 items');
  const gap = 0.2;
  const w = (11.95 - gap * (items.length - 1)) / items.length;
  items.forEach((item, index) => {
    const x = 0.7 + index * (w + gap);
    rect(slide, x, 1.9, w, 3.9, index % 2 === 0 ? C.light : 'FAFAFA');
    rect(slide, x, 1.9, w, 0.075, C.red);
    text(slide, item.value, {
      x: x + 0.25, y: 2.45, w: w - 0.5, h: 0.78,
      fontSize: 34, bold: true, color: C.red,
    });
    text(slide, item.label, {
      x: x + 0.25, y: 3.48, w: w - 0.5, h: 0.65,
      fontSize: 17, bold: true, breakLine: true, valign: 'top',
    });
    line(slide, x + 0.25, 4.42, w - 0.5, C.line, 0.8);
    text(slide, item.note || '', {
      x: x + 0.25, y: 4.68, w: w - 0.5, h: 0.65,
      fontSize: 11, color: C.gray, breakLine: true, valign: 'top',
    });
  });
  if (spec.note) {
    text(slide, spec.note, {
      x: 0.75, y: 6.15, w: 11.6, h: 0.28,
      fontSize: 10, color: C.mid,
    });
  }
}

function architecture(slide, spec, meta, number) {
  header(slide, spec, meta, number);
  const layers = spec.layers || [];
  assert(layers.length >= 2 && layers.length <= 5, 'architecture requires 2–5 layers');
  const hasNotes = Boolean(spec.notes && spec.notes.length);
  const diagramW = hasNotes ? 8.48 : 11.87;
  const labelW = hasNotes ? 1.72 : 2.15;
  const gap = 0.14;
  const h = Math.min(1.35, (5.12 - gap * (layers.length - 1)) / layers.length);
  layers.forEach((layer, index) => {
    const y = 1.52 + index * (h + gap);
    rect(slide, 0.72, y, labelW, h, index === 0 ? C.redDark : C.red);
    text(slide, layer.label, {
      x: 0.82, y: y + 0.1, w: labelW - 0.2, h: h - 0.2,
      fontSize: hasNotes ? 14 : 17, bold: true, color: C.white, align: 'center',
    });
    rect(slide, 0.72 + labelW, y, diagramW - labelW, h, index % 2 === 0 ? C.light : 'FAFAFA');
    const items = (layer.items || []).join('  ·  ');
    text(slide, items, {
      x: 0.72 + labelW + 0.25, y: y + 0.13, w: diagramW - labelW - 0.5, h: h * 0.43,
      fontSize: hasNotes ? 12 : 14, bold: true,
    });
    if (layer.description) {
      text(slide, layer.description, {
        x: 0.72 + labelW + 0.25, y: y + h * 0.58, w: diagramW - labelW - 0.5, h: h * 0.28,
        fontSize: hasNotes ? 9 : 10.5, color: C.gray,
      });
    }
  });
  if (hasNotes) notesPanel(slide, spec.notes, spec.notesTitle);
}

function flow(slide, spec, meta, number) {
  header(slide, spec, meta, number);
  const steps = spec.steps || [];
  assert(steps.length >= 3 && steps.length <= 5, 'flow requires 3–5 steps');
  assert(spec.notes && spec.notes.length, 'flow requires explanatory notes');
  const gap = 0.36;
  const nodeW = (8.48 - gap * (steps.length - 1)) / steps.length;
  const nodeY = 2.02;
  const nodeH = 1.48;
  const centers = [];
  steps.forEach((step, index) => {
    const x = 0.72 + index * (nodeW + gap);
    centers.push(x + nodeW / 2);
    rect(slide, x, nodeY, nodeW, nodeH, C.light, { line: { color: C.red, width: 1 } });
    rect(slide, x, nodeY, nodeW, 0.065, C.red);
    text(slide, String(index + 1).padStart(2, '0'), {
      x, y: 1.62, w: nodeW, h: 0.28,
      fontSize: 13, bold: true, color: C.red, align: 'center',
    });
    text(slide, step.label || step.title, {
      x: x + 0.12, y: nodeY + 0.27, w: nodeW - 0.24, h: 0.4,
      fontSize: 14, bold: true, align: 'center',
    });
    text(slide, step.detail || '', {
      x: x + 0.14, y: nodeY + 0.82, w: nodeW - 0.28, h: 0.45,
      fontSize: 9.5, color: C.gray, align: 'center', breakLine: true, valign: 'top',
    });
    if (index < steps.length - 1) arrow(slide, x + nodeW + 0.04, nodeY + nodeH / 2, gap - 0.08);
  });
  if (spec.feedback) {
    const fromIndex = typeof spec.feedback.from === 'string'
      ? steps.findIndex((step) => step.id === spec.feedback.from)
      : spec.feedback.from;
    const toIndex = typeof spec.feedback.to === 'string'
      ? steps.findIndex((step) => step.id === spec.feedback.to)
      : spec.feedback.to;
    assert(fromIndex >= 0 && toIndex >= 0, 'feedback endpoints must reference step ids');
    const fromX = centers[fromIndex];
    const toX = centers[toIndex];
    const bottomY = 4.5;
    slide.addShape(slide._presentation.ShapeType.line, {
      x: fromX, y: nodeY + nodeH, w: 0, h: bottomY - nodeY - nodeH,
      line: { color: C.red, width: 1.2, dash: 'dash' },
    });
    slide.addShape(slide._presentation.ShapeType.line, {
      x: toX, y: bottomY, w: fromX - toX, h: 0,
      line: { color: C.red, width: 1.2, dash: 'dash' },
    });
    slide.addShape(slide._presentation.ShapeType.line, {
      x: toX, y: bottomY, w: 0, h: nodeY + nodeH - bottomY,
      line: { color: C.red, width: 1.2, dash: 'dash', endArrowType: 'triangle' },
    });
    text(slide, spec.feedback.label || '反馈重试', {
      x: Math.min(fromX, toX), y: 4.68, w: Math.abs(fromX - toX), h: 0.3,
      fontSize: 10, color: C.red, align: 'center',
    });
  }
  if (spec.caption) {
    rect(slide, 0.72, 5.62, 8.48, 0.68, C.light);
    text(slide, spec.caption, {
      x: 0.98, y: 5.78, w: 7.96, h: 0.35,
      fontSize: 11, color: C.red, bold: true, align: 'center',
    });
  }
  notesPanel(slide, spec.notes, spec.notesTitle);
}

function timeline(slide, spec, meta, number) {
  header(slide, spec, meta, number);
  const steps = spec.steps || [];
  assert(steps.length >= 3 && steps.length <= 5, 'timeline requires 3–5 steps');
  const colW = 11.8 / steps.length;
  line(slide, 1.1, 3.05, 10.95, C.red, 2);
  steps.forEach((step, index) => {
    const x = 0.72 + index * colW;
    slide.addShape(slide._presentation.ShapeType.ellipse, {
      x: x + 0.35, y: 2.89, w: 0.32, h: 0.32,
      fill: { color: C.red }, line: { color: C.white, width: 1 },
    });
    text(slide, String(index + 1).padStart(2, '0'), {
      x: x + 0.25, y: 2.1, w: 0.65, h: 0.42,
      fontSize: 22, bold: true, color: C.red,
    });
    text(slide, step.title, {
      x: x + 0.22, y: 3.55, w: colW - 0.42, h: 0.55,
      fontSize: 17, bold: true, breakLine: true,
    });
    text(slide, step.detail || '', {
      x: x + 0.22, y: 4.35, w: colW - 0.48, h: 1.05,
      fontSize: 12, color: C.gray, breakLine: true, valign: 'top',
    });
    if (step.duration) {
      text(slide, step.duration, {
        x: x + 0.22, y: 5.65, w: colW - 0.48, h: 0.3,
        fontSize: 11, color: C.red, bold: true,
      });
    }
  });
}

function table(slide, spec, meta, number) {
  header(slide, spec, meta, number);
  const headers = spec.headers || [];
  const rows = spec.rows || [];
  assert(headers.length >= 2 && headers.length <= 5, 'table requires 2–5 columns');
  const colW = 11.85 / headers.length;
  const rowH = Math.min(0.72, 4.75 / (rows.length + 1));
  headers.forEach((value, index) => {
    const x = 0.72 + index * colW;
    rect(slide, x, 1.55, colW, rowH, C.red);
    text(slide, value, {
      x: x + 0.15, y: 1.55, w: colW - 0.3, h: rowH,
      fontSize: 13, bold: true, color: C.white, align: 'center',
    });
  });
  rows.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      const x = 0.72 + colIndex * colW;
      const y = 1.55 + (rowIndex + 1) * rowH;
      rect(slide, x, y, colW, rowH, rowIndex % 2 === 0 ? C.light : C.white, {
        line: { color: C.line, width: 0.5 },
      });
      text(slide, value, {
        x: x + 0.15, y, w: colW - 0.3, h: rowH,
        fontSize: 11.5, align: colIndex === 0 ? 'left' : 'center',
      });
    });
  });
}

function summary(slide, spec, meta, number) {
  slide.background = { color: C.white };
  rect(slide, 0, 0, 4.75, SLIDE_H, C.red);
  brand(slide, meta, C.white, 0.65, 0.5);
  brand(slide, meta, C.red, 10.85, 0.5);
  text(slide, spec.title || '总结', {
    x: 0.65, y: 1.45, w: 3.45, h: 0.65,
    fontSize: 30, bold: true, color: C.white,
  });
  rect(slide, 0.65, 2.32, 0.65, 0.06, C.white);
  text(slide, spec.takeaway || '', {
    x: 0.65, y: 2.75, w: 3.35, h: 2.25,
    fontSize: 23, bold: true, color: C.white, breakLine: true, valign: 'top',
  });
  text(slide, spec.closing || '谢谢', {
    x: 0.65, y: 6.35, w: 3.2, h: 0.45,
    fontSize: 17, color: C.white,
  });
  bulletList(slide, spec.bullets || [], 5.55, 1.55, 6.55, {
    fontSize: 18, rowH: 0.95,
  });
  text(slide, String(number).padStart(2, '0'), {
    x: 11.7, y: 6.85, w: 0.8, h: 0.25,
    fontSize: 10, color: C.gray, align: 'right',
  });
}

const renderers = { cover, agenda, section, content, twoColumn, metrics, architecture, flow, timeline, table, summary };

function parseArgs(args) {
  assert(args.length >= 1, 'Usage: node generate_ppt.js input.json [-o output.pptx]');
  const inputPath = path.resolve(args[0]);
  const outputIndex = args.indexOf('-o');
  let outputPath;
  if (outputIndex >= 0) {
    assert(outputIndex + 1 < args.length && args[outputIndex + 1], 'Missing output path after -o');
    outputPath = path.resolve(args[outputIndex + 1]);
  } else {
    outputPath = inputPath.replace(/\.json$/i, '.pptx');
  }
  return { inputPath, outputPath };
}

async function generatePresentation(spec, outputPath) {
  const meta = spec.meta || {};
  assert(Array.isArray(spec.slides) && spec.slides.length > 0, 'slides must be a non-empty array');
  if (meta.design === 'keynote') validateProSlides(spec);

  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = meta.author || 'Huawei PPT Skill';
  pptx.company = meta.brand || 'HUAWEI';
  pptx.subject = meta.subtitle || meta.title || 'Technical presentation';
  pptx.title = meta.title || spec.slides[0].title || 'Technical presentation';
  pptx.lang = 'zh-CN';
  pptx.theme = {
    headFontFace: FONT,
    bodyFontFace: FONT,
    lang: 'zh-CN',
  };
  pptx.defineSlideMaster({
    title: 'BLANK',
    background: { color: C.white },
    objects: [],
  });

  const pro = createPrimitives(pptx, meta, LOGO_PATH);
  spec.slides.forEach((slideSpec, index) => {
    const renderer = renderers[slideSpec.type];
    assert(slideSpec.title, `Slide ${index + 1} requires a title`);
    const slide = pptx.addSlide('BLANK');
    slide._presentation = pptx;
    const rendered = meta.design === 'keynote' && renderProSlide(slide, slideSpec, meta, index + 1, pro);
    if (!rendered) {
      assert(renderer, `Unsupported slide type: ${slideSpec.type}`);
      renderer(slide, slideSpec, meta, index + 1);
    }
    const speakerNotes = slideSpec.speakerNotes || (typeof slideSpec.notes === 'string' ? slideSpec.notes : null);
    if (speakerNotes) slide.addNotes(speakerNotes);
  });

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  await pptx.writeFile({ fileName: outputPath });
  return outputPath;
}

async function main() {
  const { inputPath, outputPath } = parseArgs(process.argv.slice(2));
  const spec = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  await generatePresentation(spec, outputPath);
  console.log(outputPath);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { parseArgs, generatePresentation };
