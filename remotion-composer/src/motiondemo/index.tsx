// npx remotion render src/motiondemo/index.tsx MotionDemo out.mp4
import React from "react";
import { Composition, registerRoot } from "remotion";
import { MotionDemo } from "./MotionDemo";
registerRoot(() => <Composition id="MotionDemo" component={MotionDemo} durationInFrames={120} fps={30} width={1080} height={1080} />);
