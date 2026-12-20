const { visualUnits } = require('./primitives');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function validateProSlides(spec) {
  spec.slides.forEach((slide, index) => {
    const at = `Slide ${index + 1} (${slide.type})`;
    assert(slide.title, `${at}: title is required`);
    assert(visualUnits(slide.title) <= 64, `${at}: title is too long; split it or shorten the conclusion`);
    const notes = slide.callouts || slide.notes || [];
    assert(notes.length <= 4, `${at}: use at most 4 explanatory callouts`);
    notes.forEach((note) => {
      if (note.detail) assert(visualUnits(note.detail) <= 90, `${at}: callout detail is too long; keep it below 90 visual units`);
    });

    if (slide.type === 'agenda') assert(slide.items?.length >= 3 && slide.items.length <= 5, `${at}: items requires 3–5 entries`);
    if (slide.type === 'problem') assert(slide.items?.length === 3, `${at}: exactly 3 problem items are required`);
    if (slide.type === 'decisions') assert(slide.items?.length >= 2 && slide.items.length <= 4, `${at}: items requires 2–4 decisions`);
    if (slide.type === 'architecture') {
      assert(slide.layers?.length >= 2 && slide.layers.length <= 5, `${at}: layers requires 2–5 entries`);
      slide.layers.forEach((layer) => assert(layer.items?.length >= 1 && layer.items.length <= 5, `${at}: each layer requires 1–5 components`));
    }
    if (slide.type === 'flow') {
      assert(slide.steps?.length >= 3 && slide.steps.length <= 5, `${at}: steps requires 3–5 entries`);
      const ids = slide.steps.map((step) => step.id).filter(Boolean);
      assert(new Set(ids).size === ids.length, `${at}: step ids must be unique`);
    }
    if (slide.type === 'sequence') {
      assert(slide.actors?.length >= 3 && slide.actors.length <= 6, `${at}: actors requires 3–6 entries`);
      assert(slide.messages?.length >= 2 && slide.messages.length <= 6, `${at}: messages requires 2–6 entries`);
      const ids = slide.actors.map((actor) => actor.id);
      assert(new Set(ids).size === ids.length, `${at}: actor ids must be unique`);
      slide.messages.forEach((message) => {
        assert(ids.includes(message.from) && ids.includes(message.to), `${at}: invalid message endpoint ${message.from} → ${message.to}`);
        assert(message.from !== message.to, `${at}: self-messages are not supported`);
      });
    }
    if (slide.type === 'funnel') {
      assert(slide.stages?.length >= 3 && slide.stages.length <= 5, `${at}: stages requires 3–5 entries`);
      assert(slide.notes?.length >= 2 && slide.notes.length <= 3, `${at}: notes requires 2–3 explanations`);
      assert(slide.source, `${at}: source is required for numeric funnel stages`);
    }
    if (slide.type === 'deployment') {
      assert(slide.zones?.length === 2, `${at}: exactly 2 availability zones are required`);
      slide.zones.forEach((zone) => assert(zone.services?.length >= 2 && zone.services.length <= 3, `${at}: each zone requires 2–3 services`));
      assert(slide.stores?.length >= 2 && slide.stores.length <= 3, `${at}: stores requires 2–3 entries`);
    }
    if (slide.type === 'evidence') {
      assert(slide.metrics?.length >= 2 && slide.metrics.length <= 3, `${at}: metrics requires 2–3 entries`);
      assert(slide.method?.items?.length >= 2 && slide.method.items.length <= 3, `${at}: method requires 2–3 explanations`);
      assert(slide.source, `${at}: source or a demo-data statement is required`);
      slide.metrics.forEach((metric) => {
        assert(Number.isFinite(metric.baseline) && Number.isFinite(metric.target), `${at}: metric baseline and target must be numbers`);
        assert(!metric.max || metric.max > 0, `${at}: metric max must be positive`);
      });
    }
    if (slide.type === 'timeline') assert(slide.steps?.length >= 3 && slide.steps.length <= 5, `${at}: steps requires 3–5 entries`);
    if (slide.type === 'summary') assert((slide.items || slide.bullets)?.length >= 2, `${at}: at least 2 decisions are required`);
  });
}

module.exports = { validateProSlides };
