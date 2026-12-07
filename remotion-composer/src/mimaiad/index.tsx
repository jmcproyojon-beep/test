// Stand-alone entry: npx remotion render src/mimaiad/index.tsx MimaiAd out.mp4 --muted
import React from "react";
import { Composition, registerRoot } from "remotion";
import { MimaiAd, FRAMES } from "./MimaiAd";
import { FPS, W, H } from "./kit";
registerRoot(() => <Composition id="MimaiAd" component={MimaiAd} durationInFrames={FRAMES} fps={FPS} width={W} height={H} />);
