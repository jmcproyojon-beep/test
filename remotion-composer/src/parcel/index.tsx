// Stand-alone entry: npx remotion render src/parcel/index.tsx ParcelStory out.mp4 --muted
import React from "react";
import { Composition, registerRoot } from "remotion";
import { ParcelStory, FRAMES } from "./Parcel";
import { FPS, W, H } from "./kit";
registerRoot(() => <Composition id="ParcelStory" component={ParcelStory} durationInFrames={FRAMES} fps={FPS} width={W} height={H} />);
