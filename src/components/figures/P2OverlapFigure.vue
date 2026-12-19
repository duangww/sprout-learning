<script setup lang="ts">
const props = withDefaults(defineProps<{ show?: string[]; quiet?: boolean }>(), {
  show: () => [],
  quiet: false
})

function cls(id: string): string {
  return props.show.includes(id) ? 'opt on' : 'opt'
}

/** 正方形 A(0,0) B(1,0) C(1,1) D(0,1)，四个圆半径 1，圆心分别是四个顶点 */
const patches = [
  'M0 0 A1 1 0 0 1 .5 .134 A1 1 0 0 1 1 0 Z',
  'M1 0 A1 1 0 0 1 .866 .5 A1 1 0 0 1 1 1 Z',
  'M0 1 A1 1 0 0 0 .5 .866 A1 1 0 0 0 1 1 Z',
  'M0 1 A1 1 0 0 1 .134 .5 A1 1 0 0 1 0 0 Z'
]
const holePath =
  'M0 0 H1 V1 H0 Z ' + patches.join(' ')
</script>

<template>
  <svg
    id="fig"
    :data-quiet="quiet ? '1' : '0'"
    viewBox="-1.24 -1.26 3.48 3.62"
    preserveAspectRatio="xMidYMid meet"
    role="img"
    aria-label="边长1的正方形，四个顶点各有一个半径1的圆，阴影是被1个或2个圆覆盖的区域"
  >
    <defs>
      <pattern id="hatch2" width=".26" height=".26" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <rect width=".26" height=".26" fill="#a8bccf" fill-opacity=".45" />
        <path d="M0 0 V.26" stroke="#7f98b0" stroke-width=".055" stroke-opacity=".55" />
      </pattern>
      <marker id="arw2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4.4" markerHeight="4.4" orient="auto">
        <path d="M0 .5 L10 5 L0 9.5 Z" fill="#7c8a97" />
      </marker>
    </defs>

    <!-- 阴影 = 四个圆的并集 − 正方形内部的白块 + 四条边中间的四小块 -->
    <g id="g-shade" :class="cls('g-shade')">
      <g fill="url(#hatch2)">
        <circle cx="0" cy="0" r="1" />
        <circle cx="1" cy="0" r="1" />
        <circle cx="1" cy="1" r="1" />
        <circle cx="0" cy="1" r="1" />
      </g>
      <rect x="0" y="0" width="1" height="1" fill="#fcfdfd" />
      <g fill="url(#hatch2)">
        <path v-for="(d, i) in patches" :key="'sp' + i" :d="d" />
      </g>
    </g>

    <!-- 白块：被 3 个或 4 个圆同时盖住的地方 -->
    <g id="g-hole" :class="cls('g-hole')">
      <path class="pop" :d="holePath" fill-rule="evenodd" fill="#3f8ee0" fill-opacity=".18" />
      <path
        class="pop"
        :d="holePath"
        fill-rule="evenodd"
        fill="none"
        stroke="#2f6ea8"
        stroke-width=".028"
        stroke-dasharray=".12 .1"
        stroke-opacity=".8"
      />
    </g>

    <!-- 四个角上的四分之一圆 -->
    <g id="g-quart" :class="cls('g-quart')">
      <path class="pop" d="M0 0 H-1 A1 1 0 0 1 0 -1 Z" fill="#ff9d3d" fill-opacity=".45" />
      <path class="pop" d="M1 0 V-1 A1 1 0 0 1 2 0 Z" fill="#ff9d3d" fill-opacity=".45" />
      <path class="pop" d="M1 1 H2 A1 1 0 0 1 1 2 Z" fill="#ff9d3d" fill-opacity=".45" />
      <path class="pop" d="M0 1 V2 A1 1 0 0 1 -1 1 Z" fill="#ff9d3d" fill-opacity=".45" />
    </g>

    <!-- 四座桥 -->
    <g id="g-bridge" :class="cls('g-bridge')">
      <path class="pop" d="M0 0 V-1 A1 1 0 0 1 .5 -.866 A1 1 0 0 1 1 -1 V0 Z" fill="#4a90d9" fill-opacity=".32" />
      <path class="pop" d="M1 0 H2 A1 1 0 0 1 1.866 .5 A1 1 0 0 1 2 1 H1 Z" fill="#4a90d9" fill-opacity=".32" />
      <path class="pop" d="M0 1 V2 A1 1 0 0 0 .5 1.866 A1 1 0 0 0 1 2 V1 Z" fill="#4a90d9" fill-opacity=".32" />
      <path class="pop" d="M0 0 H-1 A1 1 0 0 0 -.866 .5 A1 1 0 0 0 -1 1 H0 Z" fill="#4a90d9" fill-opacity=".32" />
    </g>

    <!-- 上面那一座桥单独放大看 -->
    <g id="g-bridge1" :class="cls('g-bridge1')">
      <path class="pop" d="M0 0 V-1 A1 1 0 0 1 .5 -.866 A1 1 0 0 1 1 -1 V0 Z" fill="#4a90d9" fill-opacity=".5" />
    </g>
    <g id="g-tri" :class="cls('g-tri')">
      <path class="pop" d="M0 0 L1 0 L.5 -.866 Z" fill="#17b8a1" fill-opacity=".5" />
    </g>
    <g id="g-sec" :class="cls('g-sec')">
      <path class="pop" d="M0 0 V-1 A1 1 0 0 1 .5 -.866 Z" fill="#f0a02c" fill-opacity=".62" />
      <path class="pop" d="M1 0 V-1 A1 1 0 0 0 .5 -.866 Z" fill="#f0a02c" fill-opacity=".62" />
    </g>

    <!-- 正方形四条边中间的四个小角 -->
    <g id="g-patch" :class="cls('g-patch')">
      <path v-for="(d, i) in patches" :key="'pp' + i" class="pop" :d="d" fill="#9b59c9" fill-opacity=".5" />
    </g>
    <g id="g-patch1" :class="cls('g-patch1')">
      <path class="pop" :d="patches[0]" fill="#9b59c9" fill-opacity=".8" />
    </g>

    <!-- 正方形本身 -->
    <g id="g-square" :class="cls('g-square')">
      <rect class="pop" x="0" y="0" width="1" height="1" fill="#ffd166" fill-opacity=".34" />
    </g>

    <!-- 轮廓 -->
    <g fill="none" stroke="#26343f" stroke-width=".03" stroke-linecap="round">
      <circle cx="0" cy="0" r="1" />
      <circle cx="1" cy="0" r="1" />
      <circle cx="1" cy="1" r="1" />
      <circle cx="0" cy="1" r="1" />
      <rect x="0" y="0" width="1" height="1" stroke-width=".038" />
    </g>
    <g fill="#26343f">
      <circle cx="0" cy="0" r=".035" />
      <circle cx="1" cy="0" r=".035" />
      <circle cx="1" cy="1" r=".035" />
      <circle cx="0" cy="1" r=".035" />
    </g>

    <!-- 覆盖次数 -->
    <g id="g-cnt" :class="cls('g-cnt')">
      <text class="txt" x="-.62" y="-.6" text-anchor="middle">1次</text>
      <text class="txt" x=".5" y="-.55" text-anchor="middle">2次</text>
      <text class="txt" x=".22" y=".26" text-anchor="middle">3次</text>
      <text class="txt" x=".5" y=".56" text-anchor="middle">4次</text>
    </g>

    <!-- 尺寸标注：边长 1、半径 1 -->
    <g id="g-dim" :class="cls('g-dim')">
      <path d="M.22 .5 H.42" stroke="#7c8a97" stroke-width=".02" marker-start="url(#arw2)" marker-end="url(#arw2)" />
      <path d="M.58 .5 H.78" stroke="#7c8a97" stroke-width=".02" marker-start="url(#arw2)" marker-end="url(#arw2)" />
      <path d="M0 .2 V.56" stroke="#7c8a97" stroke-width=".018" stroke-dasharray=".06 .06" />
      <path d="M1 .2 V.56" stroke="#7c8a97" stroke-width=".018" stroke-dasharray=".06 .06" />
      <text class="txt dim num" x=".5" y=".57" text-anchor="middle">1</text>
      <path d="M-.14 -.14 L-.66 -.66" stroke="#1f9d6b" stroke-width=".024" stroke-dasharray=".09 .07" />
      <text class="txt" x="-.84" y="-.78" text-anchor="middle" fill="#1f9d6b">半径 1</text>
    </g>
  </svg>
</template>

<style scoped>
svg#fig .txt {
  font-size: 0.155px;
  stroke-width: 0.04;
}
svg#fig .txt.num {
  font-size: 0.2px;
}
</style>
