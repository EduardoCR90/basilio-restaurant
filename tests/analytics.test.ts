import { test } from "node:test";
import assert from "node:assert/strict";
import { analyticsPage, contactEvent, measurementIdPattern } from "../src/lib/analytics";

test("analytics exposes only fixed or opaque content identifiers and recognizes contact links", async () => {
  assert.equal(await analyticsPage("carta"), "carta");
  assert.match(await analyticsPage("blog/private-slug"), /^articulo\/[0-9a-f]{16}$/);
  assert.notEqual(await analyticsPage("custom"), await analyticsPage("other"));
  assert.ok(measurementIdPattern.test("G-123456ABC"));
  assert.ok(!measurementIdPattern.test("G-A?anything"));
  const origin = "https://restaurant.example";
  assert.equal(contactEvent("tel:+1234567", origin), "click_phone");
  assert.equal(contactEvent("mailto:person@example.com?subject=private", origin), "click_email");
  assert.equal(contactEvent("https://wa.me/1234567?text=private", origin), "click_whatsapp");
  assert.equal(contactEvent("https://www.google.com/maps/dir/?destination=private", origin), "click_directions");
  assert.equal(contactEvent("https://wa.me.bad.example/1234", origin), undefined);
});
