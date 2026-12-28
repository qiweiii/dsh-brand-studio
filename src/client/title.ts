import type { BrandStore } from "./store.ts";

const OFFICIAL_TITLE = "DeepSeek Harness";
/**
 * Product titles that DSH itself places in the document title. DSH 0.4 RC1
 * uses `process.env.DSH_CLIENT_TITLE ?? t('brand.localBuild')`; when the
 * build-time override is absent, the localized `brand.localBuild` text is the
 * product title. An override we do not know is left untouched.
 */
const KNOWN_PRODUCT_TITLES = [
  OFFICIAL_TITLE,
  "DSH Local Build",
  "DSH 本地构建",
  "DSHローカルビルド",
  "Compilación local de DSH",
  "Version locale de DSH",
  "Lokaler DSH-Build",
  "Локальная сборка DSH",
  "Versão local do DSH",
].sort((a, b) => b.length - a.length);

export function brandTitle(upstream: string, name: string): string | null {
  for (const title of KNOWN_PRODUCT_TITLES) {
    if (upstream === title) return name;
    if (upstream.endsWith(` — ${title}`)) {
      return upstream.slice(0, upstream.length - title.length) + name;
    }
  }
  return null;
}

/** Own only known upstream title formats. No body observation or interval polling. */
export function installTitle(store: BrandStore): () => void {
  let original: string | null = null;
  let written: string | null = null;
  let observer: MutationObserver | null = null;
  let windowStart = 0;
  let writes = 0;
  let blocked = false;

  const restore = () => {
    if (written !== null && original !== null && document.title === written)
      document.title = original;
    original = null;
    written = null;
  };
  const update = () => {
    const settings = store.getSnapshot();
    if (!settings.customizeTitle || settings.name === null || blocked) return;
    const current = document.title;
    const source = current === written && original !== null ? original : current;
    const next = brandTitle(source, settings.name);
    if (next === null) {
      original = null;
      written = null;
      return;
    }
    original = source;
    if (current === next) return;
    const now = Date.now();
    if (now - windowStart > 100) {
      windowStart = now;
      writes = 0;
    }
    if (++writes > 8) {
      blocked = true;
      observer?.disconnect();
      restore();
      console.warn(
        "[dsh-brand-studio] Title customization stopped: another title writer may be active.",
      );
      return;
    }
    written = next;
    document.title = next;
  };
  const synchronize = () => {
    const settings = store.getSnapshot();
    if (!settings.customizeTitle || settings.name === null) {
      observer?.disconnect();
      observer = null;
      restore();
      blocked = false;
      return;
    }
    if (!observer && !blocked) {
      observer = new MutationObserver(() => {
        if (document.title !== written) update();
      });
      observer.observe(document.head, { childList: true, characterData: true, subtree: true });
    }
    update();
  };
  const unsubscribe = store.subscribe(synchronize);
  synchronize();
  return () => {
    unsubscribe();
    observer?.disconnect();
    restore();
  };
}
