import React from 'react';
import {Composition} from 'remotion';
import {ForexChart} from './ForexChart/ForexChart';
import {XauChart} from './XauChart/XauChart';
import {GoldInsight, type GoldInsightProps} from './GoldInsight/GoldInsight';
import {GDURATION} from './GoldInsight/theme';
import ggiDefault from './data/ggi-default.json';
import {WeeklyRecap, weeklyDuration, type WeeklyProps} from './WeeklyRecap/WeeklyRecap';
import weeklyDefault from '../data/weekly/2026-12-07.json';
import {DURATION, durationFor} from './XauChart/storyboard';
import {LessonShort} from './LessonShort/LessonShort';
import {LESSON_DURATION} from './LessonShort/theme';
import {CandleLesson} from './CandleLesson/CandleLesson';
import {CANDLE_DURATION} from './CandleLesson/theme';
import {MarketMap} from './MarketMap/MarketMap';
import {LotQuiz} from './LotQuiz/LotQuiz';
import {LDURATION} from './LotQuiz/theme';
import lotProps from './data/lot_xau_mau.json';
import {CandleCompare} from './CandleCompare/CandleCompare';
import {COMPARE_DURATION} from './CandleCompare/theme';
import {MAP_DURATION} from './MarketMap/theme';
import type {CandleCompareProps, CandleLessonProps, LotQuizProps, MarketMapProps} from './data/types';
import candleProps from './data/lesson_bullish-engulfing.json';
import mapProps from './data/map_xau_h1.json';
import compareProps from './data/compare_hammer-vs-dragonfly.json';
import type {ForexChartProps} from './data/types';
import defaultProps from './data/config.json';
import {CaseFile, CaseShort, CaseThumbnail} from './Showcase/CaseShowcase';
import {UniversalContentShort, UniversalContentThumbnail} from './ContentStudio/UniversalContentShort';
import {UniversalContentLong} from './ContentStudio/UniversalContentLong';
import showcaseCore from './content/case001.json';

// XauChart is the production composition: candles are rendered by TradingView's
// lightweight-charts, annotations by an SVG overlay. ForexChart is the earlier
// hand-drawn prototype, kept as a fallback reference.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="UniversalContentLong"
        component={UniversalContentLong}
        durationInFrames={showcaseCore.duration.longSeconds * 30}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{locale: 'vi' as const}}
      />
      <Composition
        id="UniversalContentShort"
        component={UniversalContentShort}
        durationInFrames={43 * 60}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={{locale: 'vi' as const}}
      />
      <Composition
        id="UniversalContentThumbnail"
        component={UniversalContentThumbnail}
        durationInFrames={1}
        fps={30}
        width={1280}
        height={720}
        defaultProps={{locale: 'vi' as const}}
      />
      <Composition
        id="CaseShort"
        component={CaseShort}
        durationInFrames={43 * 60}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={{locale: 'vi' as const}}
      />
      <Composition
        id="CaseFile"
        component={CaseFile}
        durationInFrames={300 * 30}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{locale: 'vi' as const}}
      />
      <Composition
        id="CaseThumbnail"
        component={CaseThumbnail}
        durationInFrames={1}
        fps={30}
        width={1280}
        height={720}
        defaultProps={{locale: 'vi' as const}}
      />
      <Composition
        id="WeeklyRecap"
        component={WeeklyRecap}
        durationInFrames={weeklyDuration(weeklyDefault as WeeklyProps)}
        calculateMetadata={({props}) => ({durationInFrames: weeklyDuration(props as WeeklyProps)})}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={weeklyDefault as WeeklyProps}
      />
      <Composition
        id="GoldInsight"
        component={GoldInsight}
        durationInFrames={GDURATION}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={ggiDefault as unknown as GoldInsightProps}
      />
      <Composition
        id="XauChart"
        component={XauChart}
        durationInFrames={DURATION}
        calculateMetadata={({props}) => ({durationInFrames: durationFor(props as ForexChartProps)})}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={defaultProps as ForexChartProps}
      />
      <Composition
        id="CandleLesson"
        component={CandleLesson}
        durationInFrames={CANDLE_DURATION}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={candleProps as CandleLessonProps}
      />
      <Composition
        id="CandleCompare"
        component={CandleCompare}
        durationInFrames={COMPARE_DURATION}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={compareProps as CandleCompareProps}
      />
      <Composition
        id="LotQuiz"
        component={LotQuiz}
        durationInFrames={LDURATION}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={lotProps as LotQuizProps}
      />
      <Composition
        id="MarketMap"
        component={MarketMap}
        durationInFrames={MAP_DURATION}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={mapProps as MarketMapProps}
      />
      <Composition
        id="LessonShort"
        component={LessonShort}
        durationInFrames={LESSON_DURATION}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={defaultProps as ForexChartProps}
      />
      <Composition
        id="ForexChart"
        component={ForexChart}
        durationInFrames={600}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={defaultProps as ForexChartProps}
      />
    </>
  );
};
