import assert from "node:assert";
import {select} from "d3-selection";
import {zoom, zoomIdentity} from "d3-zoom";
import ZoomEvent from "../src/event.js";
import {it} from "vitest";

it("zoom.on('zoom') callback", () => {
  const div = select(document.body).append("div").datum("hello");
  const z = zoom();
  div.call(z);
  let a;
  z.on("zoom", function(event, d) { a = {event, d, that: this}; });
  div.call(z.transform, zoomIdentity);
  const event = new ZoomEvent("zoom", {sourceEvent: null, target: z, transform: zoomIdentity});
  assert.deepStrictEqual(a, {event, d: "hello", that: div.node()});
  a = {};
  z.on("zoom", null);
  assert.deepStrictEqual(a, {});
});

it("zoom.on('start') callback", () => {
  const div = select(document.body).append("div").datum("hello");
  const z = zoom();
  div.call(z);
  let a;
  z.on("start", function(event, d) { a = {event, d, that: this}; });
  div.call(z.transform, zoomIdentity);
  const event = new ZoomEvent("start", {sourceEvent: null, target: z, transform: zoomIdentity});
  assert.deepStrictEqual(a, {event, d: "hello", that: div.node()});
  a = {};
  z.on("start", null);
  assert.deepStrictEqual(a, {});
});

it("zoom.on('end') callback", () => {
  const div = select(document.body).append("div").datum("hello");
  const z = zoom();
  div.call(z);
  let a;
  z.on("end", function(event, d) { a = {event, d, that: this}; });
  div.call(z.transform, zoomIdentity);
  const event = new ZoomEvent("end", {sourceEvent: null, target: z, transform: zoomIdentity});
  assert.deepStrictEqual(a, {event, d: "hello", that: div.node()});
  a = {};
  z.on("end", null);
  assert.deepStrictEqual(a, {});
});

it("zoom.on('start zoom end') callback order", () => {
  const div = select(document.body).append("div").datum("hello");
  const z = zoom();
  div.call(z);
  let a = [];
  z.on("start zoom end", function(event) { a.push(event.type); });
  div.call(z.transform, zoomIdentity);
  assert.deepStrictEqual(a, ["start", "zoom", "end"]);
  z.on("start zoom end", null);
});

it("programmatic zoom during a wheel gesture has its own source event", async () => {
  const div = select(document.body).append("div");
  const z = zoom();
  const wheel = new WheelEvent("wheel", {deltaY: -100, cancelable: true});
  const supplied = new Event("custom");
  const sources = [];
  const ended = new Promise(resolve => z.on("end", resolve));
  div.call(z.on("zoom", event => {
    sources.push(event.sourceEvent);
    if (sources.length === 1) {
      div.call(z.transform, zoomIdentity);
      div.call(z.transform, zoomIdentity, null, supplied);
    }
  }));

  div.node().dispatchEvent(wheel);

  assert.deepStrictEqual(sources, [wheel, null, supplied]);
  assert.strictEqual((await ended).sourceEvent, wheel);
});

it("a zoom transition during a wheel gesture does not inherit the wheel event", async () => {
  const div = select(document.body).append("div");
  const z = zoom();
  const wheel = new WheelEvent("wheel", {deltaY: -100, cancelable: true});
  const sources = [];
  const ended = new Promise(resolve => z.on("end", resolve));
  div.call(z.on("zoom", event => sources.push(event.sourceEvent)));

  div.node().dispatchEvent(wheel);
  await div.transition().duration(0).call(z.transform, zoomIdentity).end();

  assert.deepStrictEqual(sources, [wheel, null]);
  assert.strictEqual((await ended).sourceEvent, wheel);
});
