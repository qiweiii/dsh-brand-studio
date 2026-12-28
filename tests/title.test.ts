import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SETTINGS } from "../src/client/settings.ts";
import { BrandStore } from "../src/client/store.ts";
import { brandTitle, installTitle } from "../src/client/title.ts";

test("only known DSH product titles or their final product suffix are replaced", () => {
  assert.equal(brandTitle("DeepSeek Harness", "DFY"), "DFY");
  assert.equal(
    brandTitle("DeepSeek Harness notes — DeepSeek Harness", "大肥鱼"),
    "DeepSeek Harness notes — 大肥鱼",
  );
  // DSH 0.4 RC1 uses the localized common/brand.localBuild fallback.
  assert.equal(brandTitle("DSH Local Build", "DFY"), "DFY");
  assert.equal(brandTitle("DSH 本地构建", "DFY"), "DFY");
  assert.equal(brandTitle("First — DSH Local Build", "DFY"), "First — DFY");
  assert.equal(brandTitle("First — DSH 本地构建", "DFY"), "First — DFY");
  for (const title of [
    "DSHローカルビルド",
    "Compilación local de DSH",
    "Version locale de DSH",
    "Lokaler DSH-Build",
    "Локальная сборка DSH",
    "Versão local do DSH",
  ]) {
    assert.equal(brandTitle(`会话 — ${title}`, "DFY"), "会话 — DFY");
  }
  // A custom DSH_CLIENT_TITLE or another plugin's title is never guessed.
  assert.equal(brandTitle("Another plugin's title", "DFY"), null);
  assert.equal(brandTitle("Custom Product", "DFY"), null);
  assert.equal(brandTitle("First — Custom Product", "DFY"), null);
  assert.equal(brandTitle("DSH Local Build notes", "DFY"), null);
});

test("session changes, brand edits, disable, and disposal retain title ownership", () => {
  const documentDescriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
  const observerDescriptor = Object.getOwnPropertyDescriptor(globalThis, "MutationObserver");
  const doc = { head: {}, title: "First — DSH Local Build" };
  let notify = () => {};
  class Observer {
    constructor(callback: () => void) {
      notify = callback;
    }
    observe() {}
    disconnect() {}
  }
  Object.defineProperty(globalThis, "document", { configurable: true, value: doc });
  Object.defineProperty(globalThis, "MutationObserver", { configurable: true, value: Observer });
  let dispose = () => {};
  try {
    const store = new BrandStore({ getItem: () => null, setItem: () => {} });
    dispose = installTitle(store);
    assert.equal(doc.title, "First — DSH Local Build");
    store.commit({ ...DEFAULT_SETTINGS, name: "DFY", customizeTitle: true });
    assert.equal(doc.title, "First — DFY");
    doc.title = "Second — DSH Local Build";
    notify();
    assert.equal(doc.title, "Second — DFY");
    store.commit({ ...DEFAULT_SETTINGS, name: "DSH", customizeTitle: true });
    assert.equal(doc.title, "Second — DSH");
    store.commit({ ...DEFAULT_SETTINGS, name: "DSH", customizeTitle: false });
    assert.equal(doc.title, "Second — DSH Local Build");
    store.commit({ ...DEFAULT_SETTINGS, name: "DSH", customizeTitle: true });
    doc.title = "Second — DSH Local Build";
    notify();
    assert.equal(doc.title, "Second — DSH");
    store.commit(DEFAULT_SETTINGS);
    assert.equal(doc.title, "Second — DSH Local Build");
    store.commit({ ...DEFAULT_SETTINGS, name: "DSH", customizeTitle: true });
    doc.title = "Custom Product";
    dispose();
    assert.equal(doc.title, "Custom Product");
    // An unknown build title is left alone while enabled and restored on disable.
    dispose = installTitle(store);
    doc.title = "Custom Product";
    notify();
    assert.equal(doc.title, "Custom Product");
    store.commit({ ...DEFAULT_SETTINGS, name: "DFY", customizeTitle: false });
    assert.equal(doc.title, "Custom Product");
  } finally {
    dispose();
    if (documentDescriptor) Object.defineProperty(globalThis, "document", documentDescriptor);
    else Reflect.deleteProperty(globalThis, "document");
    if (observerDescriptor)
      Object.defineProperty(globalThis, "MutationObserver", observerDescriptor);
    else Reflect.deleteProperty(globalThis, "MutationObserver");
  }
});
