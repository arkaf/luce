import { memo, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';

// The name under the avatar, on a pill of clear glass: the site's chat pill
// (apps/docs/src/liquidGlass.ts) worked out the same way, in one shader. A
// capsule with a flat top and a rounded bezel all round it: where the bezel
// slopes, what is behind bends through it (Snell's law), pulled in from
// further inside, and the slope catches the light as a line round the edge,
// brightest at the top left. Behind it, a soft glow in the avatar's colour,
// which is what the glass has to bend; under it, a shadow, outside only. A
// shader cannot see the app behind its canvas, so that goes through the
// glass unbent, as it does through the site's pill outside Chromium.
//
// Sizes are the site's at an avatar of 180: a pill as wide as the body,
// 54 tall, its top 121 down, the name 20 on 24 with 22 either side.
const SOURCE = `
uniform float2 centre;
uniform float2 extent;
uniform float k;
uniform float2 glowR;
uniform float3 glowRgb;
uniform float glowA;
uniform float fill;
uniform float shade;

// The signed distance to the capsule, and the way out from its spine.
float capsule(float2 q, float2 e, out float2 n) {
  float r = e.y;
  float ax = max(abs(q.x) - (e.x - r), 0.0);
  float2 v = float2(q.x < 0.0 ? -ax : ax, q.y);
  float l = length(v);
  n = l > 0.0001 ? v / l : float2(0.0, -1.0);
  return l - r;
}

// The glow, a radial fade in the avatar's colour, premultiplied.
float4 glowAt(float2 p) {
  float t = length((p - centre + float2(0.0, 3.0 * k)) / glowR);
  float a = t < 0.55 ? mix(0.35, 0.12, t / 0.55) : mix(0.12, 0.0, clamp((t - 0.55) / 0.45, 0.0, 1.0));
  a *= glowA;
  return float4(glowRgb * a, a);
}

// How much of a blurred shape covers a point d outside it: the normal
// curve's share, in its logistic form.
float spread(float d, float sigma) {
  return 1.0 / (1.0 + exp(clamp(1.702 * d / sigma, -30.0, 30.0)));
}

half4 main(float2 p) {
  float2 n;
  float d = capsule(p - centre, extent, n);

  // Outside: the glow, the shadow laid over it.
  float2 m;
  float s1 = 0.5 * shade * spread(capsule(p - centre - float2(0.0, 10.0 * k), extent, m), 12.0 * k);
  float s2 = 0.35 * shade * spread(capsule(p - centre - float2(0.0, 2.0 * k), extent, m), 2.5 * k);
  float4 o = glowAt(p);
  o = float4(0.0, 0.0, 0.0, s2) + o * (1.0 - s2);
  o = float4(0.0, 0.0, 0.0, s1) + o * (1.0 - s1);

  // Inside: the glow bent in from further inside near the rim, a little
  // more saturated and lighter, a faint white over it, and the rim's light.
  float edge = max(-d, 0.0);
  float b = max(1.0, extent.y * 0.8);
  float tall = b * 0.9;
  float s = clamp(edge / b, 0.0, 1.0);
  float a1 = 1.0 - pow(1.0 - s, 4.0);
  float slope = a1 <= 0.000001 ? 1000000.0 : pow(1.0 - s, 3.0) / pow(a1, 0.75);
  float theta = s >= 1.0 ? 0.0 : atan(tall / b * slope);
  float delta = theta - asin(sin(theta) / 1.5);
  float along = tall * (pow(a1, 0.25) + 0.2) * tan(delta);
  float4 g = glowAt(p - n * along);
  float lum = dot(g.rgb, float3(0.213, 0.715, 0.072));
  float4 inside = float4(clamp(mix(float3(lum), g.rgb, 1.4) * 1.08, 0.0, 1.0), g.a);
  inside = float4(float3(fill), fill) + inside * (1.0 - fill);
  float facing = dot(n, float2(-0.6, -0.8));
  float key = pow(max(0.0, facing), 2.5);
  float back = pow(max(0.0, -facing), 2.5);
  float line = exp(-(edge / 1.15) * (edge / 1.15)) * (0.2 + 0.75 * key + 0.42 * back);
  float lit = exp(-edge / max(1.0, b * 0.25)) * (0.06 + 0.16 * key + 0.07 * back);
  float ra = min(1.0, line + lit);
  inside = float4(ra) + inside * (1.0 - ra);

  float cover = clamp(0.5 - d, 0.0, 1.0);
  return half4(mix(o, inside, cover));
}
`;

const effect = Skia.RuntimeEffect.Make(SOURCE);

/** Where the pill sits and how big it is, for an avatar of `size` and a name `font` points tall. */
export function pillMetrics(size: number, font: number) {
  return {
    top: size * (121 / 180),
    height: font * 2.7,
    pad: font * 1.1,
    min: size * 0.6,
  };
}

/** The name's own size, before a style of the app's: the site's 20 at 180, never below 12. */
export const nameFont = (size: number) => Math.max(12, Math.round((size * 20) / 180));

type Props = {
  name: string;
  /** The avatar's size: the pill's place and its smallest width follow it. */
  size: number;
  /** The width the pill and the avatar share, the wider of the two. */
  width: number;
  scheme: 'light' | 'dark';
  /** The glow's colour, the avatar's (a gradient's average), 0–1. */
  glow: number[];
  nameStyle?: StyleProp<TextStyle>;
  /** The name's width, once laid out. */
  onMeasure: (width: number) => void;
  pillWidth: number;
};

function NamePillBase({ name, size, width, scheme, glow, nameStyle, onMeasure, pillWidth }: Props) {
  const font = StyleSheet.flatten(nameStyle)?.fontSize ?? nameFont(size);
  const at = pillMetrics(size, font);
  const k = at.height / 54;
  const dark = scheme === 'dark';
  // Room round the pill for its glow and its shadow.
  const glowR = [Math.max(115 * k, pillWidth / 2 + 61 * k), 60 * k];
  const canvasW = Math.ceil(Math.max(glowR[0], pillWidth / 2 + 40 * k) * 2 + 8);
  const canvasH = Math.ceil(at.height + 110 * k);
  const left = (width - canvasW) / 2;
  const top = at.top + at.height / 2 - canvasH / 2;
  const uniforms = useMemo(
    () => ({
      centre: [canvasW / 2, canvasH / 2],
      extent: [pillWidth / 2, at.height / 2],
      k,
      glowR,
      glowRgb: [glow[0], glow[1], glow[2]],
      glowA: dark ? 1 : 0.7,
      // The site's #ffffff0d over a dark page; over a light one, frosted.
      fill: dark ? 0.05 : 0.42,
      shade: dark ? 1 : 0.3,
    }),
    // glowR is worked out from the two before it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canvasW, canvasH, pillWidth, at.height, k, glow[0], glow[1], glow[2], dark],
  );
  const [measured, setMeasured] = useState(0);
  return (
    <>
      {effect ? (
        <Canvas style={{ position: 'absolute', left, top, width: canvasW, height: canvasH }} pointerEvents="none">
          <Fill>
            <Shader source={effect} uniforms={uniforms} />
          </Fill>
        </Canvas>
      ) : null}
      {/* Wider than any name, so the name is laid out at its own width. */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: -1000, right: -1000, top: at.top, height: at.height, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text
          numberOfLines={1}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (Math.abs(w - measured) > 0.5) {
              setMeasured(w);
              onMeasure(w);
            }
          }}
          style={[
            {
              color: dark ? '#FFFFFF' : '#141416',
              fontSize: font,
              lineHeight: Math.round(font * 1.2),
              fontWeight: '600',
              letterSpacing: -0.015 * font,
            },
            nameStyle,
          ]}
        >
          {name}
        </Text>
      </View>
    </>
  );
}

export const NamePill = memo(NamePillBase);
