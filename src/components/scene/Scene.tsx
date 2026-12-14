"use client";

import { Rose } from "@/components/flower/Rose";
import { AmbientParticles } from "./AmbientParticles";
import { Atmosphere } from "./Atmosphere";
import { CameraRig } from "./CameraRig";
import { Director, type DirectorProps } from "./Director";
import { Ground } from "./Ground";
import { Lights } from "./Lights";
import type { Quality, SceneProps } from "./types";

interface Props extends SceneProps {
  quality: Quality;
  animate: boolean;
  speed: number;
  onTimeline?: DirectorProps["onTimeline"];
}

export function Scene({ state, pointer, quality, animate, speed, onTimeline }: Props) {
  return (
    <>
      <Director state={state} enabled={animate} speed={speed} onTimeline={onTimeline} />
      <CameraRig state={state} pointer={pointer} zoom={quality.zoom} />
      <Atmosphere state={state} pointer={pointer} />
      <Lights />
      <Ground state={state} />
      <Rose state={state} mobile={quality.mobile} />
      <AmbientParticles state={state} count={quality.particles} />
    </>
  );
}
