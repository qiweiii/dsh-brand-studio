import type { SnapshotSelectorHook } from "@deepseek-ai/dsh-client-store";
import { BrandWordmark } from "@deepseek-ai/dsh-client-ui-primitives";
import type { ReactNode } from "react";
import { type BrandSettings, resolveSurfaces } from "./settings.ts";

export interface BrandSourceProps {
  useSettings: SnapshotSelectorHook<BrandSettings>;
}

/** Mirror the hero slot without importing the full conversation client. */
declare module "@deepseek-ai/dsh-client-ui-slots" {
  interface SlotMap {
    "conversation.hero.brand.mark": {
      kind: "single";
      scope: "root";
      owner: { size: number };
    };
    "conversation.hero.headline": { kind: "hoc"; scope: "root"; inline: true };
  }
}

export function LogoImage({ settings, size }: { settings: BrandSettings; size: number }) {
  const edge = (size * settings.logoSize) / 24;
  return settings.logo ? (
    <img
      className="dbs-mark"
      src={settings.logo}
      width={edge}
      height={edge}
      style={{
        width: edge,
        height: edge,
        borderRadius: (size * settings.logoRadius) / 24,
        // Uploaded images need clipping for rounded corners in Electron.
        overflow: "hidden",
      }}
      alt={settings.name ?? "Logo"}
      draggable={false}
    />
  ) : null;
}

export function BrandMark({ size, useSettings }: BrandSourceProps & { size: number }) {
  return <LogoImage settings={useSettings((settings) => settings)} size={size} />;
}

/** Crop the public artwork component, preserving its exact vector typography. */
function OfficialArtwork({ part }: { part: "name" | "badge" }) {
  return (
    <span className={`dbs-official-${part}`}>
      <BrandWordmark includeMark={false} />
    </span>
  );
}

export function BrandLabel({ settings }: { settings: BrandSettings }) {
  const name = settings.name ?? "DeepSeek";
  const badge = settings.badge ?? "HARNESS";
  return (
    <span className="dbs-name">
      {settings.nameMode === "image" && settings.wordmark ? (
        <img className="dbs-wordmark" src={settings.wordmark} alt={name} draggable={false} />
      ) : settings.name === null ? (
        <OfficialArtwork part="name" />
      ) : (
        <span className="dbs-name-text">{name}</span>
      )}
      {badge &&
        (badge === "HARNESS" ? (
          <OfficialArtwork part="badge" />
        ) : (
          <span className="dbs-badge">
            <span className="dbs-badge-text">{badge}</span>
          </span>
        ))}
    </span>
  );
}

export function BrandName({ useSettings }: BrandSourceProps) {
  return <BrandLabel settings={useSettings((settings) => settings)} />;
}

export function HeroHeadline({
  useSettings,
  children,
}: BrandSourceProps & { children?: ReactNode }) {
  const { heroTitle, heroBadge } = useSettings(resolveSurfaces);
  const headline =
    heroTitle === null ? children : <span className="dbs-hero-title">{heroTitle}</span>;
  if (heroBadge === null) return <>{headline}</>;
  return (
    <span className="dbs-hero-override">
      {headline}
      {heroBadge && <HeroBadge>{heroBadge}</HeroBadge>}
    </span>
  );
}

export function HeroBadge({ children }: { children: string }) {
  return <span className="dbs-hero-badge">{children}</span>;
}
