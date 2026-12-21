const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');

const { visualUnits, fitSize } = require('../lib/primitives');
const { validateProSlides } = require('../lib/validation');

const SKILL_DIR = path.resolve(__dirname, '../..');
const GENERATE_SCRIPT = path.resolve(__dirname, '../generate_ppt.js');

function readZipEntries(zipPath) {
  const buf = fs.readFileSync(zipPath);
  const eocdSig = 0x06054b50;
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === eocdSig) {
      eocdOffset = i;
      break;
    }
  }
  assert.notEqual(eocdOffset, -1, 'invalid zip: missing EOCD');
  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  let offset = buf.readUInt32LE(eocdOffset + 16);
  const entries = new Map();

  for (let idx = 0; idx < totalEntries; idx += 1) {
    assert.equal(buf.readUInt32LE(offset), 0x02014b50, 'invalid central directory header');
    const method = buf.readUInt16LE(offset + 10);
    const compSize = buf.readUInt32LE(offset + 20);
    const nameLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commentLen = buf.readUInt16LE(offset + 32);
    const localHeaderOffset = buf.readUInt32LE(offset + 42);
    const name = buf.subarray(offset + 46, offset + 46 + nameLen).toString('utf8');
    offset += 46 + nameLen + extraLen + commentLen;

    assert.equal(buf.readUInt32LE(localHeaderOffset), 0x04034b50, 'invalid local file header');
    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const raw = buf.subarray(dataStart, dataStart + compSize);
    const content = method === 0 ? raw : zlib.inflateRawSync(raw);
    entries.set(name, content);
  }
  return entries;
}

function hasPptxGen() {
  try {
    require.resolve('pptxgenjs', { paths: [SKILL_DIR] });
    return true;
  } catch {
    return false;
  }
}

test('visualUnits and fitSize measure CJK and ASCII consistently', () => {
  assert.equal(visualUnits(''), 0);
  assert.equal(visualUnits('中文'), 2);
  assert.ok(Math.abs(visualUnits('AB') - 1.12) < 1e-6);
  assert.equal(fitSize('短标题', 24, 100, 10), 24);
  assert.equal(fitSize('这是一段非常非常长的标题文本用来测试最小字号下限', 24, 50, 10), 10);
});

test('validateProSlides accepts canonical keynote example', () => {
  const spec = JSON.parse(
    fs.readFileSync(path.join(SKILL_DIR, 'examples/ai-knowledge-keynote.json'), 'utf8'),
  );
  assert.doesNotThrow(() => validateProSlides(spec));
});

test('validateProSlides rejects schema violations with actionable messages', () => {
  assert.throws(
    () => validateProSlides({ slides: [{ type: 'cover' }] }),
    /title is required/,
  );
  assert.throws(
    () => validateProSlides({ slides: [{ type: 'cover', title: '一'.repeat(65) }] }),
    /title is too long/,
  );
  assert.throws(
    () => validateProSlides({
      slides: [{
        type: 'problem',
        title: '三项核心问题',
        items: [{ title: '1', detail: 'a' }, { title: '2', detail: 'b' }],
      }],
    }),
    /exactly 3 problem items/,
  );
  assert.throws(
    () => validateProSlides({
      slides: [{
        type: 'sequence',
        title: '不允许自环调用',
        actors: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }],
        messages: [
          { from: 'a', to: 'a', label: 'self' },
          { from: 'a', to: 'b', label: 'ok' },
        ],
      }],
    }),
    /self-messages are not supported/,
  );
  assert.throws(
    () => validateProSlides({
      slides: [{
        type: 'evidence',
        title: '缺失来源应被拒绝',
        metrics: [
          { label: 'M1', baseline: 10, target: 20 },
          { label: 'M2', baseline: 5, target: 15 },
        ],
        method: { items: [{ title: 'A', detail: 'a' }, { title: 'B', detail: 'b' }] },
      }],
    }),
    /source or a demo-data statement is required/,
  );
  assert.throws(
    () => validateProSlides({
      slides: [{
        type: 'evidence',
        title: '非数字指标应被拒绝',
        metrics: [
          { label: 'M1', baseline: '62%', target: 78 },
          { label: 'M2', baseline: 5, target: 15 },
        ],
        method: { items: [{ title: 'A', detail: 'a' }, { title: 'B', detail: 'b' }] },
        source: 'demo',
      }],
    }),
    /must be numbers/,
  );
});

test('parseArgs validates missing input and missing -o value', { skip: !hasPptxGen() }, () => {
  const { parseArgs } = require('../generate_ppt');
  assert.throws(() => parseArgs([]), /Usage:/);
  assert.throws(() => parseArgs(['input.json', '-o']), /Missing output path after -o/);
  const parsed = parseArgs(['demo.json', '-o', 'out/deck.pptx']);
  assert.ok(parsed.outputPath.endsWith(path.join('out', 'deck.pptx')));
});

test('keynote cover omits RAG watermark for non-RAG topics and respects meta.brand', { skip: !hasPptxGen() }, async () => {
  const { generatePresentation } = require('../generate_ppt');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'huawei-ppt-test-'));
  try {
    const outPath = path.join(tmpDir, 'k8s.pptx');
    const spec = {
      meta: {
        design: 'keynote',
        title: '容器调度与弹性扩缩容方案',
        brand: 'CLOUD-OPS',
        footer: '容器平台 · 评审',
      },
      slides: [
        {
          type: 'cover',
          title: '容器调度与弹性扩缩容',
          subtitle: '面向多集群的资源治理实践',
          statement: '隔离突发流量并降低尾延迟。',
        },
        {
          type: 'evidence',
          title: '零值与越界指标安全渲染',
          metrics: [
            { label: '冷启动失败率', unit: '%', baseline: 0, target: 0 },
            { label: '吞吐上限', unit: 'k', baseline: 120, target: 150, max: 100 },
          ],
          method: {
            items: [
              { title: '压测窗口', detail: '30 分钟稳态流量' },
              { title: '基线对照', detail: '同规格集群对比' },
            ],
          },
          takeaway: '边界指标渲染安全',
          source: '单元测试数据',
        },
        {
          type: 'summary',
          title: '四项核心决策回顾',
          takeaway: '调度、隔离、观测与回归形成闭环',
          items: [
            { title: '决策一', detail: '分离在线与离线节点池。' },
            { title: '决策二', detail: '按 P95 指标触发预扩容。' },
            { title: '决策三', detail: '单集群故障自动摘流。' },
            { title: '决策四', detail: '变更前先跑回归压测。' },
          ],
        },
      ],
    };

    await generatePresentation(spec, outPath);
    assert.ok(fs.existsSync(outPath));
    const entries = readZipEntries(outPath);
    const slide1 = entries.get('ppt/slides/slide1.xml').toString('utf8');
    const slide2 = entries.get('ppt/slides/slide2.xml').toString('utf8');
    const slide3 = entries.get('ppt/slides/slide3.xml').toString('utf8');

    assert.doesNotMatch(slide1, />RAG</);
    assert.doesNotMatch(slide1, /检索增强生成/);
    assert.match(slide1, /CLOUD-OPS/);
    assert.doesNotMatch(slide2, /="[^"]*NaN[^"]*"/);
    // Bar width must stay capped at track width (4.65in = 4251960 EMU) even when value > max
    const barExtMatches = [...slide2.matchAll(/<a:off x="2148840" y="\d+"\/>\s*<a:ext cx="(\d+)"/g)];
    assert.ok(barExtMatches.length >= 2, 'expected metric bar tracks and fills');
    for (const match of barExtMatches) {
      assert.ok(Number(match[1]) <= 4251960, `bar width ${match[1]} exceeded track width`);
    }
    assert.match(slide3, /CLOUD-OPS/);
    assert.match(slide3, /决策四/);
    // Summary 4th item must stay above footer line (7.06in = 6455664 EMU)
    const summaryItemY = [...slide3.matchAll(/<a:off x="5413248" y="(\d+)"\/>\s*<a:ext cx="\d+" cy="(\d+)"/g)];
    assert.ok(summaryItemY.length >= 4, 'expected 4 summary items');
    for (const match of summaryItemY) {
      assert.ok(Number(match[1]) + Number(match[2]) < 6455664, 'summary item overlaps footer');
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('bundled keynote and legacy example decks render end-to-end via CLI', { skip: !hasPptxGen() }, () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'huawei-ppt-examples-'));
  try {
    for (const [filename, expectedSlides] of [
      ['examples/ai-knowledge-keynote.json', 10],
      ['examples/ai-knowledge-technical.json', 7],
    ]) {
      const inputPath = path.join(SKILL_DIR, filename);
      const outputPath = path.join(tmpDir, `${path.basename(filename, '.json')}.pptx`);
      execFileSync(process.execPath, [GENERATE_SCRIPT, inputPath, '-o', outputPath], {
        stdio: 'pipe',
      });
      const entries = readZipEntries(outputPath);
      const slideFiles = [...entries.keys()].filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name));
      assert.equal(slideFiles.length, expectedSlides, `${filename} should produce ${expectedSlides} slides`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
