"use client";

import { Component, type ReactNode } from "react";
import { COMPONENTS } from "@/components/backgrounds";
import PreviewClip from "@/components/ui/PreviewClip";
import type { BackgroundMeta } from "@/lib/registry";

/** If a scene can't run here, say without WebGL, the still behind it stays and so does the page. */
class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Renders one background into whatever box it is given.
 *
 * "fill" scenes size themselves to the box. "contain" scenes are fixed-ratio
 * canvases: they are scaled to fit and letterboxed on the scene's own colour,
 * so a 16:9 tile never crops a skyline off the bottom.
 */
export default function BackgroundStage({ meta }: { meta: BackgroundMeta }) {
  // Video-only scenes were rendered offline, so the recording is the scene.
  if (meta.videoOnly) return <PreviewClip slug={meta.slug} fit="contain" eager />;

  const Scene = COMPONENTS[meta.slug];
  if (!Scene) return null;

  if (meta.fit === "contain") {
    return (
      <Fallback key={meta.slug}>
      <div
        className="absolute inset-0 flex items-center justify-center overflow-hidden"
        style={{ background: meta.bg ?? "#000" }}
      >
        {/* The canvases set width:100% inline; the important modifiers win over it. */}
        <Scene className="!h-full !w-auto !max-w-full !object-contain" />
      </div>
      </Fallback>
    );
  }

  return (
    <Fallback key={meta.slug}>
      <Scene />
    </Fallback>
  );
}
