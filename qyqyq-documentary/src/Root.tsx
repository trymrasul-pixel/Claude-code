import React from 'react';
import { Composition, Still } from 'remotion';
import { Documentary } from './Documentary';
import { Thumbnail } from './Thumbnail';
import { DURATION, FPS } from './timeline';

export const Root: React.FC = () => (
  <>
    <Composition id="Documentary" component={Documentary} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Still id="Thumbnail" component={Thumbnail} width={1920} height={1080} />
  </>
);
