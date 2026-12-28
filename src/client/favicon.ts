import { resolveSurfaces } from "./settings.ts";
import type { BrandStore } from "./store.ts";

/** Override the tab icon only; leave touch icons and the install manifest alone. */
export function installFavicon(store: BrandStore, page = document): () => void {
  let icon: HTMLLinkElement | undefined;
  const stock = new Map<HTMLLinkElement, string | null>();
  const inactive = "not all";
  const restore = () => {
    icon?.remove();
    icon = undefined;
    for (const [link, media] of stock) {
      if (link.getAttribute("media") !== inactive) continue;
      if (media === null) link.removeAttribute("media");
      else link.setAttribute("media", media);
    }
    stock.clear();
  };
  const sync = () => {
    const settings = store.getSnapshot();
    const logo = resolveSurfaces(settings).useLogoAsFavicon ? settings.logo : null;
    if (logo === null) {
      restore();
      return;
    }
    if (!icon) {
      for (const link of page.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')) {
        if (!/\/favicon(?:-dark)?\.svg$/.test(new URL(link.href, page.baseURI).pathname)) continue;
        stock.set(link, link.getAttribute("media"));
        link.setAttribute("media", inactive);
      }
      icon = page.createElement("link");
      icon.rel = "icon";
      icon.type = "image/png";
      icon.href = logo;
      page.head.append(icon);
    } else if (icon.href !== logo) {
      icon.href = logo;
    }
  };
  const unsubscribe = store.subscribe(sync);
  sync();
  return () => {
    unsubscribe();
    restore();
  };
}
