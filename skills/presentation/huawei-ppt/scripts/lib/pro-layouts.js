const { C, TYPE, GRID } = require('./theme');
const { fitSize } = require('./primitives');

function cover(slide, spec, meta, number, p) {
  slide.background = { color: C.paper };
  p.box(slide, 0, 0, 4.72, GRID.height, C.red);
  p.box(slide, 4.72, 0, 0.08, GRID.height, C.redDark);
  p.text(slide, meta.brand || 'HUAWEI', { x: 0.65, y: 0.5, w: 1.5, h: 0.3, fontSize: 13, bold: true, color: C.paper, charSpacing: 1.2 });
  p.logo(slide, { x: 11.05, y: 0.5 });
  p.text(slide, spec.kicker || 'TECHNICAL REVIEW', { x: 0.65, y: 1.38, w: 3.4, h: 0.24, fontSize: 9.5, bold: true, color: C.paper, charSpacing: 1.5 });
  p.text(slide, spec.title, { x: 0.65, y: 1.88, w: 3.55, h: 1.55, fontSize: 35, bold: true, color: C.paper, breakLine: true, valign: 'top' });
  p.box(slide, 0.65, 3.68, 0.7, 0.055, C.paper);
  p.text(slide, spec.subtitle, { x: 0.65, y: 3.98, w: 3.45, h: 0.88, fontSize: 15, color: C.paper, breakLine: true, valign: 'top' });
  p.text(slide, [spec.author || meta.author, spec.date || meta.date].filter(Boolean).join('  ·  '), { x: 0.65, y: 6.65, w: 3.6, h: 0.25, fontSize: 10, color: C.paper });

  if (spec.keyword) {
    p.text(slide, spec.keyword, { x: 5.55, y: 1.42, w: 5.9, h: 0.52, fontSize: 27, bold: true, color: C.ink });
  }
  if (spec.watermark) {
    p.text(slide, spec.watermark, { x: 5.48, y: 1.95, w: 5.5, h: 1.35, fontSize: 76, bold: true, color: C.redSoft, charSpacing: 4 });
  }
  const points = [
    { x: 6.0, y: 3.3, c: C.red }, { x: 8.05, y: 2.92, c: C.blue },
    { x: 10.2, y: 3.35, c: C.red }, { x: 7.05, y: 4.25, c: C.slate },
    { x: 9.25, y: 4.18, c: C.teal }, { x: 11.55, y: 2.62, c: C.slate },
  ];
  const edges = [[0,1],[1,2],[0,3],[1,4],[2,4],[2,5],[3,4]];
  edges.forEach(([a,b], index) => p.line(slide, points[a].x + 0.12, points[a].y + 0.12, points[b].x - points[a].x, points[b].y - points[a].y, { color: index === 3 ? C.red : C.line, width: index === 3 ? 1.8 : 1.1 }));
  points.forEach((point, index) => {
    p.circle(slide, point.x, point.y, index % 3 === 0 ? 0.26 : 0.2, point.c);
    p.circle(slide, point.x + 0.055, point.y + 0.055, 0.07, C.paper);
  });
  p.text(slide, spec.statement, { x: 5.58, y: 4.62, w: 6.15, h: 0.85, fontSize: 15, color: C.slate, breakLine: true, valign: 'top' });
  const chips = Array.isArray(spec.chips) ? spec.chips : [];
  chips.slice(0, 3).forEach((chip, index) => p.pill(slide, chip, 5.58 + index * 2.03, 5.68, 1.78, { fill: index === 0 ? C.redSoft : C.canvas, color: index === 0 ? C.red : C.slate, h: 0.42, fontSize: 10.5 }));
  if (spec.cover_note) {
    p.text(slide, spec.cover_note, { x: 5.58, y: 6.42, w: 5.9, h: 0.25, fontSize: 10.5, bold: true, color: C.red });
  }
}

function agenda(slide, spec, meta, number, p) {
  p.header(slide, spec, number);
  const items = spec.items || [];
  const gap = 0.22;
  const w = (12.03 - gap * (items.length - 1)) / items.length;
  items.forEach((raw, index) => {
    const item = typeof raw === 'string' ? { title: raw } : raw;
    const x = GRID.margin + index * (w + gap);
    p.box(slide, x, 1.85, w, 3.85, index === 0 ? C.redSoft : C.canvas, { rounded: true, line: { color: index === 0 ? C.red : C.line, width: index === 0 ? 1.2 : 0.7 } });
    p.text(slide, String(index + 1).padStart(2, '0'), { x: x + 0.25, y: 2.15, w: 1.0, h: 0.55, fontSize: 28, bold: true, color: C.red });
    p.box(slide, x + 0.25, 2.88, 0.45, 0.045, C.red);
    p.text(slide, item.title, { x: x + 0.25, y: 3.18, w: w - 0.5, h: 0.82, fontSize: fitSize(item.title, 18, w - 0.5, 14), bold: true, breakLine: true, valign: 'top' });
    p.text(slide, item.detail || '', { x: x + 0.25, y: 4.22, w: w - 0.5, h: 0.78, fontSize: 11, color: C.slate, breakLine: true, valign: 'top' });
    if (item.question) p.text(slide, item.question, { x: x + 0.25, y: 5.2, w: w - 0.5, h: 0.3, fontSize: 9.5, bold: true, color: C.red });
  });
  p.takeaway(slide, spec.takeaway || '先建立整体认知，再下钻关键链路，最后用证据完成闭环', { y: 6.08 });
}

function problem(slide, spec, meta, number, p) {
  p.header(slide, spec, number);
  const items = spec.items || [];
  const w = 3.5;
  items.forEach((item, index) => {
    const x = 0.75 + index * 4.08;
    p.box(slide, x, 1.95, w, 2.7, index === 1 ? C.redSoft : C.canvas, { rounded: true, line: { color: index === 1 ? C.red : C.line, width: 1 } });
    p.badge(slide, String(index + 1).padStart(2, '0'), x + 0.25, 2.2, { d: 0.38, fill: index === 1 ? C.red : C.slate });
    p.text(slide, item.title, { x: x + 0.25, y: 2.82, w: w - 0.5, h: 0.45, fontSize: 19, bold: true, color: index === 1 ? C.red : C.ink });
    p.text(slide, item.detail, { x: x + 0.25, y: 3.45, w: w - 0.5, h: 0.65, fontSize: 11, color: C.slate, breakLine: true, valign: 'top' });
    if (item.impact) p.pill(slide, item.impact, x + 0.25, 4.18, w - 0.5, { h: 0.32, fill: C.paper, color: index === 1 ? C.red : C.slate, fontSize: 9 });
    if (index < items.length - 1) p.arrow(slide, x + w + 0.12, 3.25, 0.34, 0, { color: C.muted });
  });
  if (spec.callouts) p.callouts(slide, spec.callouts, { y: 5.0, h: 0.78 });
  p.takeaway(slide, spec.takeaway, { y: 6.08 });
  p.source(slide, spec.source);
}

function decisions(slide, spec, meta, number, p) {
  p.header(slide, spec, number);
  const items = spec.items || [];
  const gap = 0.25;
  const w = (12.03 - gap * (items.length - 1)) / items.length;
  items.forEach((item, index) => {
    const x = GRID.margin + index * (w + gap);
    p.box(slide, x, 1.78, w, 3.98, C.canvas, { rounded: true, line: { color: C.line, width: 0.7 } });
    p.text(slide, String(index + 1).padStart(2, '0'), { x: x + 0.28, y: 2.02, w: 1.0, h: 0.58, fontSize: 30, bold: true, color: C.red });
    const y = 2.82;
    p.circle(slide, x + 0.3, y, 0.28, index === 0 ? C.red : C.blue);
    p.circle(slide, x + 1.02, y + 0.18, 0.22, C.slate);
    p.circle(slide, x + 1.68, y - 0.04, 0.24, C.red);
    p.line(slide, x + 0.55, y + 0.14, 0.48, 0.08, { color: C.muted, width: 1.2 });
    p.line(slide, x + 1.23, y + 0.19, 0.46, -0.15, { color: C.red, width: 1.2 });
    p.text(slide, item.title, { x: x + 0.28, y: 3.38, w: w - 0.56, h: 0.58, fontSize: 18, bold: true, breakLine: true });
    p.text(slide, item.detail, { x: x + 0.28, y: 4.13, w: w - 0.56, h: 0.72, fontSize: 11, color: C.slate, breakLine: true, valign: 'top' });
    p.box(slide, x + 0.28, 5.0, w - 0.56, 0.48, C.paper, { rounded: true });
    p.text(slide, item.tradeoff || '', { x: x + 0.42, y: 5.0, w: w - 0.84, h: 0.48, fontSize: 9.5, color: C.red, bold: true });
  });
  p.takeaway(slide, spec.takeaway, { y: 6.08 });
}

function architecture(slide, spec, meta, number, p) {
  p.header(slide, spec, number);
  const layers = spec.layers || [];
  const top = 1.65;
  const gap = layers.length > 4 ? 0.09 : 0.12;
  const h = Math.min(0.72, (3.35 - gap * (layers.length - 1)) / layers.length);
  layers.forEach((layer, layerIndex) => {
    const y = top + layerIndex * (h + gap);
    p.box(slide, 0.65, y, 12.03, h, layerIndex % 2 ? C.paper : C.canvas, { rounded: true, line: { color: C.line, width: 0.65 } });
    p.box(slide, 0.65, y, 0.06, h, layerIndex === 0 ? C.red : C.slate);
    p.text(slide, layer.label, { x: 0.88, y, w: 1.35, h, fontSize: 13, bold: true, color: layerIndex === 0 ? C.red : C.ink });
    const items = layer.items || [];
    const itemGap = 0.12;
    const itemArea = layer.description ? 7.15 : 9.7;
    const itemW = Math.min(1.85, (itemArea - itemGap * (items.length - 1)) / Math.max(items.length, 1));
    items.forEach((raw, itemIndex) => {
      const item = typeof raw === 'string' ? { label: raw } : raw;
      const x = 2.35 + itemIndex * (itemW + itemGap);
      p.pill(slide, item.label || item.title, x, y + h / 2 - 0.2, itemW, { h: 0.4, fill: item.active ? C.redSoft : C.paper, color: item.active ? C.red : C.slate, line: { color: item.active ? C.red : C.line, width: 0.7 }, fontSize: 10 });
    });
    if (layer.description) p.text(slide, layer.description, { x: 9.75, y: y + 0.08, w: 2.55, h: h - 0.16, fontSize: 9, color: C.slate, align: 'right' });
    if (layerIndex < layers.length - 1) p.arrow(slide, 6.65, y + h + 0.01, 0, gap - 0.02, { color: layer.flow ? C.red : C.muted, width: 1 });
  });
  if (spec.legend) {
    const legends = Array.isArray(spec.legend) ? spec.legend : [spec.legend];
    legends.forEach((label, index) => p.pill(slide, label, 8.5 + index * 1.75, 1.25, 1.55, { h: 0.28, fill: C.canvas, fontSize: 8.5, bold: false }));
  }
  if (spec.callouts || spec.notes) p.callouts(slide, spec.callouts || spec.notes, { y: 5.15, h: 0.75 });
  p.takeaway(slide, spec.takeaway, { y: 6.08 });
  p.source(slide, spec.source);
}

function sequence(slide, spec, meta, number, p) {
  p.header(slide, spec, number);
  const actors = spec.actors || [];
  const messages = spec.messages || [];
  const actorW = 1.75;
  const step = 11.45 / actors.length;
  const centers = {};
  actors.forEach((actor, index) => {
    const x = 0.8 + index * step + (step - actorW) / 2;
    centers[actor.id] = x + actorW / 2;
    p.node(slide, actor, { x, y: 1.72, w: actorW, h: 0.58 }, { active: actor.active, fontSize: 11.5 });
    p.line(slide, x + actorW / 2, 2.38, 0, 2.95, { color: C.line, width: 0.8, dashed: true });
  });
  messages.forEach((message, index) => {
    const y = 2.68 + index * 0.52;
    const fromX = centers[message.from];
    const toX = centers[message.to];
    if (fromX === undefined || toX === undefined) throw new Error(`Unknown sequence endpoint: ${message.from} → ${message.to}`);
    const fallback = message.type === 'fallback';
    p.arrow(slide, fromX, y, toX - fromX, 0, { color: fallback ? C.red : (message.type === 'data' ? C.blue : C.slate), width: fallback ? 1.4 : 1.05, dashed: fallback || message.dashed });
    p.text(slide, `${String(index + 1).padStart(2, '0')}  ${message.label}`, { x: Math.min(fromX, toX) + 0.08, y: y - 0.29, w: Math.max(Math.abs(toX - fromX) - 0.16, 1.4), h: 0.24, fontSize: 9, color: fallback ? C.red : C.slate, align: 'center' });
  });
  if (spec.callouts || spec.notes) p.callouts(slide, spec.callouts || spec.notes, { y: 5.55, h: 0.45 });
  p.takeaway(slide, spec.takeaway, { y: 6.2 });
  p.source(slide, spec.source, { y: 6.75 });
}

function flow(slide, spec, meta, number, p) {
  p.header(slide, spec, number);
  const steps = spec.steps || [];
  const gap = 0.36;
  const w = (12.03 - gap * (steps.length - 1)) / steps.length;
  const centers = [];
  steps.forEach((step, index) => {
    const x = GRID.margin + index * (w + gap);
    centers.push(x + w / 2);
    p.node(slide, { ...step, number: String(index + 1).padStart(2, '0') }, { x, y: 2.0, w, h: 1.65 }, { active: index === 0 || step.active, number: String(index + 1).padStart(2, '0'), fontSize: 14 });
    if (index < steps.length - 1) p.arrow(slide, x + w + 0.05, 2.82, gap - 0.1, 0);
  });
  if (spec.feedback) {
    const from = typeof spec.feedback.from === 'string' ? steps.findIndex((step) => step.id === spec.feedback.from) : spec.feedback.from;
    const to = typeof spec.feedback.to === 'string' ? steps.findIndex((step) => step.id === spec.feedback.to) : spec.feedback.to;
    if (from < 0 || to < 0) throw new Error('Invalid feedback endpoints');
    const y = 4.25;
    p.line(slide, centers[from], 3.65, 0, y - 3.65, { color: C.red, width: 1.2, dashed: true });
    p.line(slide, centers[to], y, centers[from] - centers[to], 0, { color: C.red, width: 1.2, dashed: true });
    p.arrow(slide, centers[to], y, 0, 3.65 - y, { dashed: true });
    p.text(slide, spec.feedback.label || '反馈重试', { x: Math.min(centers[from], centers[to]), y: 4.38, w: Math.abs(centers[from] - centers[to]), h: 0.26, fontSize: 10, color: C.red, align: 'center' });
  }
  if (spec.callouts || spec.notes) p.callouts(slide, spec.callouts || spec.notes, { y: 5.0, h: 0.78 });
  p.takeaway(slide, spec.takeaway || spec.caption, { y: 6.08 });
}

function funnel(slide, spec, meta, number, p) {
  p.header(slide, spec, number);
  const stages = spec.stages || [];
  stages.forEach((stage, index) => {
    const w = 7.25 - index * 0.7;
    const x = 0.72 + index * 0.35;
    const y = 1.78 + index * 0.89;
    p.box(slide, x, y, w, 0.66, index === stages.length - 1 ? C.redSoft : (index % 2 ? C.blueSoft : C.canvas), { rounded: true, line: { color: index === stages.length - 1 ? C.red : C.line, width: 0.8 } });
    p.text(slide, stage.value, { x: x + 0.25, y, w: 1.25, h: 0.66, fontSize: 21, bold: true, color: index === stages.length - 1 ? C.red : C.ink });
    p.text(slide, stage.label, { x: x + 1.55, y: y + 0.05, w: 1.7, h: 0.3, fontSize: 12.5, bold: true });
    p.text(slide, stage.detail || '', { x: x + 3.25, y: y + 0.06, w: w - 3.5, h: 0.5, fontSize: 9.5, color: C.slate, align: 'right' });
    if (index < stages.length - 1) p.arrow(slide, x + w / 2, y + 0.68, 0, 0.17, { color: C.muted, width: 0.9 });
  });
  const notes = spec.notes || [];
  notes.forEach((item, index) => {
    const y = 1.9 + index * 1.18;
    p.box(slide, 8.85, y, 0.05, 0.85, index === 0 ? C.red : C.slate);
    p.text(slide, item.title || item.text, { x: 9.1, y, w: 3.35, h: 0.32, fontSize: 13, bold: true, color: index === 0 ? C.red : C.ink });
    p.text(slide, item.detail, { x: 9.1, y: y + 0.38, w: 3.35, h: 0.55, fontSize: 10, color: C.slate, breakLine: true, valign: 'top' });
  });
  p.takeaway(slide, spec.takeaway, { y: 6.08 });
  p.source(slide, spec.source);
}

function deployment(slide, spec, meta, number, p) {
  p.header(slide, spec, number);
  p.node(slide, { label: spec.clientLabel || '调用方', detail: 'API / Web' }, { x: 0.68, y: 2.65, w: 1.25, h: 1.05 }, { fontSize: 12 });
  p.node(slide, { label: '负载均衡', detail: '健康检查' }, { x: 2.25, y: 2.65, w: 1.3, h: 1.05 }, { active: true, fontSize: 11 });
  p.arrow(slide, 1.95, 3.18, 0.27, 0);
  const zones = spec.zones || [];
  const zoneCenters = [];
  zones.slice(0, 2).forEach((zone, zoneIndex) => {
    const x = 3.9 + zoneIndex * 3.05;
    zoneCenters.push(x + 1.25);
    p.box(slide, x, 1.85, 2.55, 3.4, zoneIndex === 0 ? C.canvas : C.blueSoft, { rounded: true, line: { color: zoneIndex === 0 ? C.line : C.blue, width: 0.9 } });
    p.pill(slide, zone.label, x + 0.25, 2.05, 2.05, { h: 0.34, fill: C.paper, color: zoneIndex === 0 ? C.red : C.blue, fontSize: 10 });
    (zone.services || []).forEach((service, index) => {
      p.node(slide, typeof service === 'string' ? { label: service } : service, { x: x + 0.25, y: 2.65 + index * 0.72, w: 2.05, h: 0.54 }, { fontSize: 10.5 });
    });
    p.arrow(slide, 3.55, 3.18, x - 3.58, zoneIndex ? 0.35 : -0.35, { color: C.slate, width: 1.1 });
  });
  if (zoneCenters.length === 2) {
    p.arrow(slide, zoneCenters[0], 4.85, zoneCenters[1] - zoneCenters[0], 0, { color: C.red, dashed: true, width: 1.1 });
    p.text(slide, spec.failoverLabel || '故障切换', { x: zoneCenters[0], y: 4.92, w: zoneCenters[1] - zoneCenters[0], h: 0.22, fontSize: 9, color: C.red, align: 'center' });
  }
  p.arrow(slide, 9.52, 3.25, 0.5, 0, { color: C.blue, width: 1.05 });
  const stores = spec.stores || [];
  p.box(slide, 10.05, 1.85, 2.6, 3.4, C.canvas, { rounded: true, line: { color: C.line, width: 0.8 } });
  p.text(slide, spec.storeLabel || '持久化与观测', { x: 10.3, y: 2.05, w: 2.1, h: 0.34, fontSize: 11, bold: true, align: 'center' });
  stores.forEach((store, index) => p.node(slide, typeof store === 'string' ? { label: store } : store, { x: 10.3, y: 2.65 + index * 0.72, w: 2.1, h: 0.54 }, { fontSize: 10.5 }));
  if (spec.callouts || spec.notes) p.callouts(slide, spec.callouts || spec.notes, { y: 5.45, h: 0.55 });
  p.takeaway(slide, spec.takeaway, { y: 6.2 });
}

function evidence(slide, spec, meta, number, p) {
  p.header(slide, spec, number);
  const metrics = spec.metrics || [];
  p.pill(slide, '基线', 5.9, 1.55, 0.85, { h: 0.3, fill: C.canvas, color: C.muted, fontSize: 8.5 });
  p.pill(slide, '目标', 6.88, 1.55, 0.85, { h: 0.3, fill: C.redSoft, color: C.red, fontSize: 8.5 });
  metrics.forEach((metric, index) => {
    const y = 2.05 + index * 1.15;
    const rawMax = metric.max || Math.max(metric.baseline, metric.target) * 1.12;
    const max = rawMax > 0 ? rawMax : 1;
    const baselineRatio = Math.min(1, Math.max(0, metric.baseline / max));
    const targetRatio = Math.min(1, Math.max(0, metric.target / max));
    p.text(slide, metric.label, { x: 0.7, y, w: 1.55, h: 0.45, fontSize: 12, bold: true });
    p.text(slide, metric.unit || '', { x: 0.7, y: y + 0.42, w: 1.55, h: 0.25, fontSize: 8.5, color: C.muted });
    p.box(slide, 2.35, y, 4.65, 0.25, C.canvas, { rounded: true });
    if (baselineRatio > 0) p.box(slide, 2.35, y, 4.65 * baselineRatio, 0.25, 'AAB2BC', { rounded: true });
    p.text(slide, `${metric.baseline}${metric.unit || ''}`, { x: 7.12, y: y - 0.03, w: 0.85, h: 0.28, fontSize: 9.5, color: C.muted, align: 'right' });
    p.box(slide, 2.35, y + 0.42, 4.65, 0.3, C.canvas, { rounded: true });
    if (targetRatio > 0) p.box(slide, 2.35, y + 0.42, 4.65 * targetRatio, 0.3, C.red, { rounded: true });
    p.text(slide, `${metric.target}${metric.unit || ''}`, { x: 7.12, y: y + 0.39, w: 0.85, h: 0.3, fontSize: 10.5, bold: true, color: C.red, align: 'right' });
    if (metric.delta) p.pill(slide, metric.delta, 8.05, y + 0.2, 0.85, { h: 0.3, fill: C.redSoft, color: C.red, fontSize: 8.5 });
  });
  const method = spec.method || {};
  p.box(slide, 9.25, 1.72, 0.055, 3.85, C.red);
  p.text(slide, method.title || '验证口径', { x: 9.55, y: 1.8, w: 2.8, h: 0.38, fontSize: 15, bold: true, color: C.red });
  (method.items || []).forEach((item, index) => {
    p.text(slide, item.title || item.text, { x: 9.55, y: 2.45 + index * 0.86, w: 2.8, h: 0.28, fontSize: 11, bold: true });
    p.text(slide, item.detail, { x: 9.55, y: 2.76 + index * 0.86, w: 2.8, h: 0.48, fontSize: 9.5, color: C.slate, breakLine: true, valign: 'top' });
  });
  p.takeaway(slide, spec.takeaway, { y: 6.08 });
  p.source(slide, spec.source || '演示数据，仅用于说明验证方法，不代表真实项目结果');
}

function timeline(slide, spec, meta, number, p) {
  p.header(slide, spec, number);
  const steps = spec.steps || [];
  const gap = 0.22;
  const w = (12.03 - gap * (steps.length - 1)) / steps.length;
  p.line(slide, 0.95, 1.98, 11.35, 0, { color: C.line, width: 1.4 });
  steps.forEach((step, index) => {
    const x = GRID.margin + index * (w + gap);
    p.badge(slide, String(index + 1).padStart(2, '0'), x + 0.12, 1.8, { d: 0.38, fill: index === 0 ? C.red : C.slate });
    p.box(slide, x, 2.48, w, 3.15, index === 0 ? C.redSoft : C.canvas, { rounded: true, line: { color: index === 0 ? C.red : C.line, width: 0.8 } });
    p.text(slide, step.title, { x: x + 0.22, y: 2.75, w: w - 0.44, h: 0.45, fontSize: 16, bold: true, color: index === 0 ? C.red : C.ink });
    p.text(slide, step.detail, { x: x + 0.22, y: 3.32, w: w - 0.44, h: 0.7, fontSize: 10, color: C.slate, breakLine: true, valign: 'top' });
    p.box(slide, x + 0.22, 4.18, w - 0.44, 0.58, C.paper, { rounded: true });
    p.text(slide, step.deliverable || '', { x: x + 0.34, y: 4.18, w: w - 0.68, h: 0.58, fontSize: 9.5, color: C.ink, bold: true });
    p.text(slide, step.gate || step.duration || '', { x: x + 0.22, y: 5.05, w: w - 0.44, h: 0.3, fontSize: 9.5, bold: true, color: C.red });
  });
  p.takeaway(slide, spec.takeaway, { y: 6.08 });
  p.source(slide, spec.source);
}

function section(slide, spec, meta, number, p) {
  slide.background = { color: C.navy };
  p.text(slide, meta.brand || 'HUAWEI', { x: 11.1, y: 0.48, w: 1.5, h: 0.3, fontSize: 12, bold: true, color: C.paper, align: 'right' });
  p.text(slide, String(spec.number || number).padStart(2, '0'), { x: 0.68, y: 1.35, w: 2.4, h: 1.0, fontSize: 62, bold: true, color: C.red });
  p.box(slide, 0.75, 2.65, 0.72, 0.06, C.red);
  p.text(slide, spec.title, { x: 0.75, y: 3.05, w: 10.9, h: 0.75, fontSize: 32, bold: true, color: C.paper });
  p.text(slide, spec.subtitle || '', { x: 0.78, y: 4.05, w: 9.8, h: 0.72, fontSize: 16, color: 'AAB3C0', breakLine: true });
  p.footer(slide, number, { dark: true });
}

function summary(slide, spec, meta, number, p) {
  slide.background = { color: C.navy };
  p.box(slide, 0, 0, 0.12, GRID.height, C.red);
  p.text(slide, meta.brand || 'HUAWEI', { x: 0.68, y: 0.52, w: 1.5, h: 0.3, fontSize: 13, bold: true, color: C.paper, charSpacing: 1.2 });
  p.box(slide, 10.9, 0.38, 1.78, 0.55, C.paper, { rounded: true });
  p.logo(slide, { x: 11.04, y: 0.48 });
  p.text(slide, spec.title || '技术决策回顾', { x: 0.68, y: 1.48, w: 3.85, h: 0.6, fontSize: 28, bold: true, color: C.paper });
  p.text(slide, spec.takeaway, { x: 0.68, y: 2.48, w: 3.85, h: 2.2, fontSize: 24, bold: true, color: C.paper, breakLine: true, valign: 'top' });
  p.text(slide, spec.closing || '谢谢', { x: 0.68, y: 6.35, w: 2.2, h: 0.35, fontSize: 15, color: 'AAB3C0' });
  const items = spec.items || spec.bullets || [];
  const rowH = Math.min(1.55, 5.2 / Math.max(items.length, 1));
  items.forEach((raw, index) => {
    const item = typeof raw === 'string' ? { title: raw } : raw;
    const y = 1.48 + index * rowH;
    p.text(slide, String(index + 1).padStart(2, '0'), { x: 5.05, y, w: 0.65, h: 0.45, fontSize: 22, bold: true, color: C.red });
    p.text(slide, item.title || item.text, { x: 5.92, y, w: 6.2, h: 0.42, fontSize: 17, bold: true, color: C.paper });
    if (item.detail) p.text(slide, item.detail, { x: 5.92, y: y + 0.48, w: 6.15, h: Math.min(0.52, Math.max(0.35, rowH - 0.58)), fontSize: 10.5, color: 'AAB3C0', breakLine: true, valign: 'top' });
    if (index < items.length - 1) p.line(slide, 5.92, y + rowH - 0.25, 6.0, 0, { color: '303947', width: 0.7 });
  });
  p.footer(slide, number, { dark: true });
}

const renderers = { cover, agenda, problem, decisions, architecture, sequence, flow, funnel, deployment, evidence, timeline, section, summary };

function renderProSlide(slide, spec, meta, number, p) {
  const renderer = renderers[spec.type];
  if (!renderer) return false;
  renderer(slide, spec, meta, number, p);
  return true;
}

module.exports = { renderProSlide };
