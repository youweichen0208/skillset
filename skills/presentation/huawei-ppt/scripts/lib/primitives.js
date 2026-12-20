const fs = require('fs');
const { C, FONT, TYPE, GRID } = require('./theme');

function visualUnits(value) {
  return [...String(value || '')].reduce((sum, char) => sum + (/^[\x00-\xff]$/.test(char) ? 0.56 : 1), 0);
}

function fitSize(value, preferred, width, minimum = 9) {
  return Math.max(minimum, Math.min(preferred, width / Math.max(visualUnits(value), 1)));
}

function createPrimitives(pptx, meta, logoPath) {
  function text(slide, value, options = {}) {
    slide.addText(String(value ?? ''), {
      fontFace: FONT,
      margin: 0,
      color: C.ink,
      fit: 'shrink',
      valign: 'mid',
      breakLine: false,
      ...options,
    });
  }

  function box(slide, x, y, w, h, fill = C.paper, options = {}) {
    slide.addShape(options.rounded ? pptx.ShapeType.roundRect : pptx.ShapeType.rect, {
      x, y, w, h,
      fill: { color: fill, transparency: options.transparency || 0 },
      line: options.line || { color: fill, transparency: 100 },
      radius: options.radius,
    });
  }

  function line(slide, x, y, w, h = 0, options = {}) {
    slide.addShape(pptx.ShapeType.line, {
      x, y, w, h,
      line: {
        color: options.color || C.line,
        width: options.width || 1,
        dash: options.dashed ? 'dash' : 'solid',
        beginArrowType: options.beginArrow ? 'triangle' : 'none',
        endArrowType: options.endArrow ? 'triangle' : 'none',
      },
    });
  }

  function arrow(slide, x, y, w, h = 0, options = {}) {
    line(slide, x, y, w, h, { color: C.red, width: 1.4, endArrow: true, ...options });
  }

  function circle(slide, x, y, d, fill = C.red, options = {}) {
    slide.addShape(pptx.ShapeType.ellipse, {
      x, y, w: d, h: d,
      fill: { color: fill },
      line: options.line || { color: fill, transparency: 100 },
    });
  }

  function pill(slide, value, x, y, w, options = {}) {
    const h = options.h || 0.36;
    box(slide, x, y, w, h, options.fill || C.canvas, { rounded: true, line: options.line });
    text(slide, value, {
      x: x + 0.1, y, w: w - 0.2, h,
      fontSize: options.fontSize || 10,
      bold: options.bold !== false,
      color: options.color || C.slate,
      align: 'center',
    });
  }

  function badge(slide, value, x, y, options = {}) {
    const d = options.d || 0.3;
    circle(slide, x, y, d, options.fill || C.red);
    text(slide, value, {
      x, y: y - 0.005, w: d, h: d,
      fontSize: options.fontSize || 9,
      bold: true,
      color: options.color || C.paper,
      align: 'center',
    });
  }

  function logo(slide, options = {}) {
    const x = options.x || 11.1;
    const y = options.y || 0.36;
    if (fs.existsSync(logoPath)) {
      slide.addImage({ path: logoPath, x, y, w: 1.5, h: 0.34 });
    } else {
      text(slide, 'HUAWEI', { x, y, w: 1.5, h: 0.3, fontSize: 12, bold: true, color: C.red, align: 'right' });
    }
  }

  function footer(slide, number, options = {}) {
    const color = options.dark ? '6F7885' : C.muted;
    line(slide, GRID.margin, 7.06, 12.03, 0, { color: options.dark ? '2A3240' : C.line, width: 0.6 });
    text(slide, meta.footer || meta.title || '技术汇报', {
      x: GRID.margin, y: 7.14, w: 8.2, h: 0.16,
      fontSize: TYPE.small, color,
    });
    text(slide, String(number).padStart(2, '0'), {
      x: 11.95, y: 7.12, w: 0.7, h: 0.18,
      fontSize: TYPE.small, color, align: 'right',
    });
  }

  function header(slide, spec, number) {
    slide.background = { color: spec.background || C.paper };
    logo(slide);
    text(slide, spec.kicker || 'TECHNICAL REVIEW', {
      x: GRID.margin, y: 0.28, w: 5.2, h: 0.2,
      fontSize: TYPE.section, color: C.red, bold: true, charSpacing: 1.3,
    });
    box(slide, GRID.margin, 0.65, 0.055, 0.48, C.red);
    const size = fitSize(spec.title, TYPE.title, 10.9, 20);
    text(slide, spec.title, {
      x: 0.84, y: 0.57, w: 10.5, h: 0.62,
      fontSize: size, bold: true, color: C.ink,
    });
    if (spec.subtitle) {
      text(slide, spec.subtitle, {
        x: 0.84, y: 1.22, w: 11.1, h: 0.25,
        fontSize: TYPE.subtitle, color: C.slate,
      });
    }
    footer(slide, number);
  }

  function node(slide, spec, geometry, options = {}) {
    const { x, y, w, h } = geometry;
    const active = options.active || spec.active;
    const fill = active ? C.redSoft : (spec.fill || C.paper);
    box(slide, x, y, w, h, fill, {
      rounded: true,
      line: { color: active ? C.red : (spec.stroke || C.line), width: active ? 1.4 : 0.8 },
    });
    if (options.number || spec.number) badge(slide, options.number || spec.number, x + 0.14, y + 0.13, { d: 0.28 });
    text(slide, spec.label || spec.title, {
      x: x + 0.15, y: y + (options.number || spec.number ? 0.48 : 0.15), w: w - 0.3, h: 0.38,
      fontSize: fitSize(spec.label || spec.title, options.fontSize || TYPE.node, w - 0.3, 10),
      bold: true,
      color: active ? C.red : C.ink,
      align: options.align || 'center',
    });
    if (spec.detail) {
      text(slide, spec.detail, {
        x: x + 0.16, y: y + h - 0.58, w: w - 0.32, h: 0.4,
        fontSize: options.detailSize || 9.5,
        color: C.slate,
        align: 'center',
        breakLine: true,
        valign: 'top',
      });
    }
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  }

  function takeaway(slide, value, options = {}) {
    const y = options.y || 6.1;
    const x = options.x || GRID.margin;
    const w = options.w || 12.03;
    box(slide, x, y, w, 0.48, options.fill || C.redSoft, { rounded: true });
    box(slide, x, y, 0.06, 0.48, C.red);
    text(slide, value, {
      x: x + 0.22, y, w: w - 0.42, h: 0.48,
      fontSize: options.fontSize || 11.5,
      bold: true,
      color: options.color || C.red,
      align: options.align || 'left',
    });
  }

  function callouts(slide, items, options = {}) {
    const y = options.y || 5.18;
    const h = options.h || 0.72;
    const gap = 0.22;
    const w = (12.03 - gap * (items.length - 1)) / items.length;
    items.forEach((raw, index) => {
      const item = typeof raw === 'string' ? { title: raw } : raw;
      const x = GRID.margin + index * (w + gap);
      if (item.title) badge(slide, String(index + 1).padStart(2, '0'), x, y + 0.03, { d: 0.3 });
      text(slide, item.title || item.text, {
        x: x + 0.42, y, w: w - 0.42, h: 0.3,
        fontSize: 10.5, bold: true, color: C.ink,
      });
      if (item.detail) {
        text(slide, item.detail, {
          x: x + 0.42, y: y + 0.32, w: w - 0.42, h: h - 0.3,
          fontSize: 9, color: C.slate, valign: 'top', breakLine: true,
        });
      }
    });
  }

  function source(slide, value, options = {}) {
    if (!value) return;
    text(slide, value, {
      x: options.x || GRID.margin, y: options.y || 6.72, w: options.w || 11.8, h: 0.18,
      fontSize: TYPE.small, color: C.muted,
    });
  }

  function grid(slide, options = {}) {
    const color = options.color || C.line;
    for (let x = 0.8; x < GRID.width; x += 0.52) {
      for (let y = 1.6; y < 6.5; y += 0.52) circle(slide, x, y, 0.018, color);
    }
  }

  return { text, box, line, arrow, circle, pill, badge, logo, footer, header, node, takeaway, callouts, source, grid };
}

module.exports = { createPrimitives, fitSize, visualUnits };
