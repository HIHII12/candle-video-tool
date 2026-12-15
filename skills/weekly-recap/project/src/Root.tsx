import React from 'react';
import {Composition} from 'remotion';
import {WeeklyRecap, weeklyDuration, type WeeklyProps} from './WeeklyRecap';
import example from '../data/example.json';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="WeeklyRecap"
    component={WeeklyRecap}
    durationInFrames={weeklyDuration(example as WeeklyProps)}
    calculateMetadata={({props}) => ({durationInFrames: weeklyDuration(props as WeeklyProps)})}
    fps={60}
    width={1080}
    height={1920}
    defaultProps={example as WeeklyProps}
  />
);
