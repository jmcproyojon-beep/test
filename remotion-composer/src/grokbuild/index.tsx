// Stand-alone entry: npx remotion render src/grokbuild/index.tsx GrokBuild out.mp4 --muted
import React from "react";
import { Composition, registerRoot } from "remotion";
import { GrokBuild, FRAMES } from "./GrokBuild";
import { FPS, W, H } from "./kit";
const Root: React.FC = () => <Composition id="GrokBuild" component={GrokBuild} durationInFrames={FRAMES} fps={FPS} width={W} height={H} />;
registerRoot(Root);
