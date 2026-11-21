import React from 'react';
export default function Svg(props: React.SVGProps<SVGSVGElement>) {
  return React.createElement('svg', props);
}
export function Circle({
  rotation,
  origin,
  ...props
}: React.SVGProps<SVGCircleElement> & { rotation?: number; origin?: string }) {
  return React.createElement('circle', {
    ...props,
    ...(rotation !== undefined
      ? {
          transform: `rotate(${rotation} ${(origin || '0,0').replace(
            ',',
            ' ',
          )})`,
        }
      : {}),
  });
}
export const Line = (props: React.SVGProps<SVGLineElement>) =>
  React.createElement('line', props);
export const Path = (props: React.SVGProps<SVGPathElement>) =>
  React.createElement('path', props);
export const Text = (props: React.SVGProps<SVGTextElement>) =>
  React.createElement('text', props);

export const Defs = (props: React.SVGProps<SVGDefsElement>) =>
  React.createElement('defs', props);
export const LinearGradient = (
  props: React.SVGProps<SVGLinearGradientElement>,
) => React.createElement('linearGradient', props);
export const Rect = (props: React.SVGProps<SVGRectElement>) =>
  React.createElement('rect', props);
export const Stop = (props: React.SVGProps<SVGStopElement>) =>
  React.createElement('stop', props);

export const RadialGradient = (
  props: React.SVGProps<SVGRadialGradientElement>,
) => React.createElement('radialGradient', props);

export const Ellipse = (props: React.SVGProps<SVGEllipseElement>) =>
  React.createElement('ellipse', props);
export function G({
  rotation,
  origin,
  ...props
}: React.SVGProps<SVGGElement> & { rotation?: number; origin?: string }) {
  return React.createElement('g', {
    ...props,
    ...(rotation !== undefined
      ? {
          transform: `rotate(${rotation} ${(origin || '0,0').replace(
            ',',
            ' ',
          )})`,
        }
      : {}),
  });
}
