<script setup lang="ts">
const props = withDefaults(defineProps<{ show?: string[]; quiet?: boolean }>(), {
  show: () => [],
  quiet: false
})

function cls(id: string): string {
  return props.show.includes(id) ? 'opt on' : 'opt'
}
</script>

<template>
  <svg
    id="fig"
    :data-quiet="quiet ? '1' : '0'"
    viewBox="-1.2 -3.15 10.4 4.55"
    preserveAspectRatio="xMidYMid meet"
    role="img"
    aria-label="题3图形：左右两个直径4分米的半圆，中间两片叶形，左右两块阴影"
  >
    <defs>
      <pattern id="hatch" width=".3" height=".3" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <rect width=".3" height=".3" fill="#a8bccf" fill-opacity=".38" />
        <path d="M0 0 V.3" stroke="#7f98b0" stroke-width=".07" stroke-opacity=".55" />
      </pattern>
      <marker id="arw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0 .5 L10 5 L0 9.5 Z" fill="#7c8a97" />
      </marker>
    </defs>

    <g id="g-shade">
      <path d="M0 0 A2 2 0 0 1 2 -2 A2 2 0 0 0 4 0 Z" fill="url(#hatch)" />
      <path d="M8 0 A2 2 0 0 0 6 -2 A2 2 0 0 1 4 0 Z" fill="url(#hatch)" />
    </g>

    <g id="g-hiHumpL" :class="cls('g-hiHumpL')">
      <path class="pop" d="M0 0 A2 2 0 0 1 4 0 Z" fill="#ffa04a" fill-opacity=".30" />
    </g>
    <g id="g-hiL" :class="cls('g-hiL')">
      <path class="pop" d="M0 0 A2 2 0 0 1 2 -2 A2 2 0 0 0 4 0 Z" fill="#ff9d3d" fill-opacity=".55" />
    </g>
    <g id="g-hiR" :class="cls('g-hiR')">
      <path class="pop" d="M8 0 A2 2 0 0 0 6 -2 A2 2 0 0 1 4 0 Z" fill="#ff9d3d" fill-opacity=".55" />
    </g>

    <path d="M2 -2 A2 2 0 0 0 4 0 A2 2 0 0 0 2 -2 Z" fill="#ffffff" />
    <path d="M6 -2 A2 2 0 0 1 4 0 A2 2 0 0 1 6 -2 Z" fill="#ffffff" />

    <g id="g-quarters" :class="cls('g-quarters')">
      <path class="pop" d="M2 0 L4 0 A2 2 0 0 0 2 -2 Z" fill="#4a90d9" fill-opacity=".34" />
      <path class="pop" d="M4 -2 L2 -2 A2 2 0 0 0 4 0 Z" fill="#f0a02c" fill-opacity=".34" />
    </g>
    <g id="g-hiLeaf" :class="cls('g-hiLeaf')">
      <path class="pop" d="M2 -2 A2 2 0 0 0 4 0 A2 2 0 0 0 2 -2 Z" fill="#17b8a1" fill-opacity=".45" />
      <path class="pop" d="M6 -2 A2 2 0 0 1 4 0 A2 2 0 0 1 6 -2 Z" fill="#17b8a1" fill-opacity=".45" />
    </g>

    <g fill="none" stroke="#26343f" stroke-width=".075" stroke-linecap="round">
      <path d="M0 0 A2 2 0 0 1 4 0" />
      <path d="M4 0 A2 2 0 0 1 8 0" />
      <path d="M2 -2 A2 2 0 0 0 6 -2" />
      <path d="M0 0 H8" />
    </g>
    <circle cx="4" cy="0" r=".075" fill="#26343f" />

    <g id="g-square" :class="cls('g-square')">
      <rect
        class="pop"
        x="2"
        y="-2"
        width="2"
        height="2"
        fill="none"
        stroke="#d1861f"
        stroke-width=".055"
        stroke-dasharray=".16 .12"
      />
      <text class="txt dim" x="3" y="-2.16" text-anchor="middle">2</text>
      <text class="txt dim" x="1.9" y="-.94" text-anchor="end">2</text>
    </g>

    <g id="g-dimBase" :class="cls('g-dimBase')">
      <g stroke="#7c8a97" stroke-width=".045">
        <path d="M0 0 V.42" />
        <path d="M4 0 V.42" />
        <path d="M8 0 V.42" />
      </g>
      <g stroke="#7c8a97" stroke-width=".045" marker-start="url(#arw)" marker-end="url(#arw)">
        <path d="M.3 .32 H3.7" />
        <path d="M4.3 .32 H7.7" />
      </g>
      <text class="txt dim num" x="2" y=".82" text-anchor="middle">4</text>
      <text class="txt dim num" x="6" y=".82" text-anchor="middle">4</text>
    </g>
    <g id="g-dimTop" :class="cls('g-dimTop')">
      <g stroke="#7c8a97" stroke-width=".045">
        <path d="M2 -2 V-2.44" />
        <path d="M6 -2 V-2.44" />
      </g>
      <path
        d="M2.3 -2.4 H5.7"
        stroke="#7c8a97"
        stroke-width=".045"
        marker-start="url(#arw)"
        marker-end="url(#arw)"
      />
      <text class="txt dim num" x="4" y="-2.64" text-anchor="middle">4</text>
    </g>

    <g id="g-mirror" :class="cls('g-mirror')">
      <path d="M4 -2.3 V.58" stroke="#9aa8b4" stroke-width=".045" stroke-dasharray=".14 .12" />
    </g>
    <g id="g-radius" :class="cls('g-radius')">
      <path d="M2 0 V-2" stroke="#1f9d6b" stroke-width=".055" stroke-dasharray=".14 .1" />
      <text class="txt" x="1.82" y="-.95" text-anchor="end" fill="#1f9d6b">2</text>
    </g>
  </svg>
</template>
