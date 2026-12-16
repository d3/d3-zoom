import assert from "node:assert";
import {zoom, zoomIdentity} from "d3-zoom";
import {select} from "d3-selection";
import {JSDOM} from "jsdom";
import {it} from "vitest";

it("zoom.filter receives (event, d) and filters", () => {
  const div = select(document.body).append("div").datum("hello");
  const z = zoom();
  div.call(z);
  div.call(z.transform, zoomIdentity);
  z.filter();
  const event = {bubbles: true, cancelable: true, detail: {type: "fake"}};
  let a, b;
  z.on("zoom", function() { b = arguments; }).filter(function() { a = arguments; });
  div.dispatch("dblclick", event);
  assert.strictEqual(a[0].detail.type, "fake");
  assert.strictEqual(a[1], "hello");
  assert.strictEqual(b, undefined); // our fake dblclick was rejected
  // temporary: avoid a crash due to starting a transition
  z.duration(0);
  z.filter(() => true);
  div.dispatch("dblclick", event);
  assert(b !== undefined); // our fake dblclick was accepted
  div.interrupt();
});

it("zoom.extent receives (d)", () => {
  const div = select(document.body).append("div").datum("hello");
  const z = zoom();
  div.call(z);
  div.call(z.transform, zoomIdentity);
  const extent = z.extent();
  const event = {bubbles: true, cancelable: true, detail: {type: "fake"}};
  let a;
  z.extent(function() {
    a = arguments;
    a[-1] = this;
    return extent.apply(this, arguments);
  });
  div.dispatch("dblclick", event);
  assert.strictEqual(a[0], "hello")
  assert.strictEqual(a[-1], div.node());
  div.interrupt();
});

function mouse(target, type, x) {
  const view = target.ownerDocument.defaultView;
  const event = new view.MouseEvent(type, {
    view,
    bubbles: true,
    cancelable: true,
    clientX: x,
    buttons: type === "mouseup" ? 0 : 1
  });
  target.dispatchEvent(event);
  return event;
}

for (const [stop, stopZoom] of [
  ["removing the element", div => div.remove()],
  ["removing the zoom listeners", div => div.on(".zoom", null)]
]) {
  for (const nextEvent of ["mousemove", "mouseup"]) {
    it(`ends a mouse gesture on ${nextEvent} after ${stop}`, () => {
      const {window} = new JSDOM();
      const div = select(window.document.body).append("div");
      const outside = select(window.document.body).append("div").node();
      const view = select(window);
      const events = [];
      const reachesTarget = [];
      const z = zoom().on("start zoom end", event => events.push(event));
      div.call(z);
      outside.addEventListener(nextEvent, event => reachesTarget.push(event));

      try {
        mouse(div.node(), "mousedown", 10);
        mouse(div.node(), "mousemove", 20);
        assert.deepStrictEqual(events.map(event => event.type), ["start", "zoom"]);
        const lastTransform = div.property("__zoom");

        stopZoom(div);
        const event = mouse(outside, nextEvent, 30);
        assert.equal(event.defaultPrevented, false);
        assert.deepStrictEqual(reachesTarget, [event]);
        assert.deepStrictEqual(events.map(event => event.type), ["start", "zoom", "end"]);
        assert.deepStrictEqual(events[2].transform, lastTransform);
        assert.equal(view.on("mousemove.zoom"), undefined);
        assert.equal(view.on("mouseup.zoom"), undefined);
        assert.equal(view.on("dragstart.drag"), undefined);

        mouse(outside, "mouseup", 40);
        assert.equal(events.length, 3);
      } finally {
        window.close();
      }
    });
  }
}
