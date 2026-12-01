<script setup lang="ts">
import type { CompanionLook } from '../../../shared/reward-demo'

withDefaults(defineProps<{ look: CompanionLook; mood?: string }>(), { mood: 'idle' })
</script>

<template>
  <!-- Integer coordinates and hard edges keep the sprite crisp at every size. -->
  <svg viewBox="0 0 40 48" fill="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" class="companion-avatar" :class="`mood-${mood}`" aria-hidden="true" focusable="false">
    <path d="M11 44H29V45H32V46H8V45H11Z" fill="#44405c" opacity=".18" />
    <g class="pixel-body">
      <g fill="#3f3449">
        <path v-if="look.hairstyle === 'long'" d="M9 15H31V18H32V34H29V36H25V33H15V36H11V34H8V18H9Z" />
        <g v-else-if="look.hairstyle === 'twintails'"><path d="M6 13H11V15H12V24H10V29H7V31H3V29H4V21H3V16H4V14H6ZM29 13H34V14H36V16H37V21H36V29H37V31H33V29H30V24H28V15H29Z" /></g>
      </g>
      <g :fill="look.hair">
        <path v-if="look.hairstyle === 'long'" d="M10 17H30V20H31V33H28V34H26V31H14V34H12V33H9V20H10Z" />
        <g v-else-if="look.hairstyle === 'twintails'"><path d="M6 15H10V17H11V23H9V28H6V29H5V21H4V17H5V16H6ZM30 15H34V16H35V17H36V21H35V29H34V28H31V23H29V17H30Z" /><path d="M5 19H7V25H6V28H5ZM33 19H35V23H34V27H33Z" fill="#fff" opacity=".16" /></g>
      </g>
      <path d="M14 35H26V37H27V43H29V45H21V43H19V45H11V43H13V37H14Z" fill="#3f3449" />
      <path d="M15 35H19V42H14V38H15ZM21 35H25V38H26V42H21Z" fill="#ffdbbd" />
      <path d="M14 39H19V43H14ZM21 39H26V43H21Z" fill="#fff2df" />
      <path d="M13 43H19V44H12V43ZM21 43H27V44H21Z" :fill="look.hair" />
      <path d="M15 26H25V28H28V30H29V34H31V37H28V39H12V37H9V34H11V30H12V28H15Z" fill="#3f3449" />
      <path d="M15 28H25V29H27V33H28V36H29V37H26V38H14V37H11V36H12V33H13V29H15Z" :fill="look.outfit" />
      <path d="M16 29H18V35H16ZM14 34H16V37H14ZM23 29H25V35H23Z" fill="white" opacity=".18" />
      <path d="M13 37H27V38H13Z" fill="#fff0d7" />
      <path d="M17 26H23V29H21V30H19V29H17Z" fill="#ffdbbd" />
      <path d="M15 28H17V29H19V31H17V30H15ZM23 28H25V30H23V31H21V29H23Z" fill="#fff7e8" />
      <path d="M19 29H21V31H19Z" fill="#3f3449" /><rect x="19" y="31" width="2" height="1" fill="#ffe69a" />
      <g class="pixel-arm-left"><path d="M12 29H15V33H13V36H10V35H9V32H10V30H12Z" fill="#3f3449" /><path d="M12 30H14V32H11V33H10V32H11V31H12Z" :fill="look.outfit" /><path d="M10 33H13V35H10Z" fill="#ffdbbd" /></g>
      <g class="pixel-arm-right"><path d="M25 29H28V30H30V32H31V35H30V36H27V33H25Z" fill="#3f3449" /><path d="M26 30H28V31H29V32H30V33H27V32H26Z" :fill="look.outfit" /><path d="M27 33H30V35H27Z" fill="#ffdbbd" /></g>
      <g class="pixel-head">
        <path d="M14 5H26V6H29V8H31V11H32V22H30V25H27V27H13V25H10V22H8V11H9V8H11V6H14Z" fill="#3f3449" />
        <path d="M14 6H26V7H29V9H30V12H31V22H29V24H26V26H14V24H11V22H9V12H10V9H12V7H14Z" :fill="look.hair" />
        <path d="M12 13H28V15H29V21H27V24H24V25H16V24H13V21H11V15H12Z" fill="#ffdfc5" />
        <path d="M13 14H27V16H28V20H26V23H23V24H16V23H14V21H12V16H13Z" fill="#ffead5" />
        <path d="M10 12H30V15H27V13H26V16H23V13H22V15H19V13H18V16H15V14H13V17H10Z" :fill="look.hair" />
        <path d="M10 16H12V23H10ZM28 16H30V23H28Z" :fill="look.hair" />
        <path d="M14 8H21V9H16V10H13V12H11V10H12V9H14ZM25 9H28V11H29V12H27V11H25Z" fill="white" opacity=".22" />
        <g v-if="mood === 'sleep'" :fill="look.eyes"><path d="M14 19H18V20H14ZM22 19H26V20H22Z" /></g>
        <g v-else-if="mood === 'happy' || mood === 'celebrate'" :fill="look.eyes"><path d="M15 17H17V18H18V19H16V18H15V19H14V18H15ZM23 17H25V18H26V19H24V18H23V19H22V18H23Z" /></g>
        <g v-else class="pixel-eyes"><path d="M14 17H18V18H14ZM22 17H26V18H22Z" fill="#3f3449" /><path d="M15 18H18V21H15ZM22 18H25V21H22Z" :fill="look.eyes" /><path d="M15 18H16V19H15ZM22 18H23V19H22Z" fill="white" /><path d="M16 20H18V21H16ZM23 20H25V21H23Z" fill="#3f3449" opacity=".4" /></g>
        <path d="M12 21H15V22H12ZM25 21H28V22H25Z" fill="#f4a6aa" />
        <path v-if="mood === 'drag'" d="M19 22H21V24H19Z" fill="#bc727f" />
        <path v-else-if="mood === 'happy' || mood === 'celebrate'" d="M18 22H22V23H21V24H19V23H18Z" fill="#bc727f" />
        <path v-else d="M19 22H21V23H19Z" fill="#bc727f" />
        <g class="pixel-accessory">
          <g v-if="look.accessory === 'leaf'"><path d="M25 4H28V5H29V7H31V5H34V8H32V10H27V8H25Z" fill="#426a54" /><path d="M26 5H28V7H29V8H30V7H32V6H33V8H31V9H28V7H26Z" fill="#b0d77a" /></g>
          <g v-else-if="look.accessory === 'flower'"><path d="M27 4H30V6H32V9H30V11H27V9H25V6H27Z" fill="#a6668a" /><path d="M28 5H29V7H31V8H29V10H28V8H26V7H28Z" fill="#ffb6ce" /><rect x="28" y="7" width="1" height="1" fill="#ffe091" /></g>
          <g v-else-if="look.accessory === 'moon'"><path d="M29 3H32V5H30V8H32V10H28V9H26V5H27V4H29Z" fill="#a78c55" /><path d="M29 4H30V5H28V8H30V9H28V8H27V5H28V4Z" fill="#ffe49a" /></g>
          <g v-else-if="look.accessory === 'crown'"><path d="M14 2H16V4H18V2H19V0H21V2H22V4H24V2H26V7H14Z" fill="#ac8645" /><path d="M15 4H17V5H19V3H21V5H23V4H25V6H15Z" fill="#ffe49a" /><rect x="19" y="5" width="2" height="1" fill="#ee9eac" /></g>
          <g v-else><path d="M28 3H30V5H33V7H31V8H32V10H29V9H27V10H25V8H26V7H24V5H27V4H28Z" fill="#ae8a4c" /><path d="M28 5H30V6H32V7H30V9H28V8H26V6H28Z" fill="#ffe49a" /></g>
        </g>
      </g>
    </g>
    <g v-if="mood === 'happy' || mood === 'celebrate'" class="pixel-hearts" fill="#df87ab"><path d="M3 8H5V9H6V8H8V11H7V12H6V13H5V12H4V11H3ZM33 16H35V17H36V16H38V19H37V20H36V21H35V20H34V19H33Z" /></g>
    <path v-if="mood === 'sleep'" d="M33 10H37V11H36V12H35V13H37V14H33V13H34V12H35V11H33ZM34 4H39V5H38V6H37V7H36V8H39V9H34V8H35V7H36V6H37V5H34Z" fill="#8b86b6" />
  </svg>
</template>

<style scoped>
.companion-avatar { display: block; width: 100%; height: 100%; image-rendering: pixelated; overflow: visible; pointer-events: none; }
.pixel-body { transform-origin: 20px 43px; }.pixel-arm-right { transform-origin: 27px 30px; }
@media (prefers-reduced-motion: no-preference) {
  .pixel-body { animation: pixel-idle 2.4s steps(2, end) infinite; }
  .mood-hover .pixel-body { transform: translateY(-1px); animation: none; }
  .mood-happy .pixel-arm-right, .mood-celebrate .pixel-arm-right, .mood-greeting .pixel-arm-right { animation: pixel-wave .4s steps(2, end) 4 alternate; }
  .mood-celebrate .pixel-body { animation: pixel-hop .5s steps(3, end) 2; }
  .mood-drag .pixel-body { animation: pixel-dangle .6s steps(2, end) infinite alternate; }
  .pixel-hearts { animation: pixel-heart 1.2s steps(3, end) infinite; }
  @keyframes pixel-idle { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-1px); } }
  @keyframes pixel-wave { from { transform: translateY(0); } to { transform: translateY(-2px) translateX(1px); } }
  @keyframes pixel-hop { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
  @keyframes pixel-dangle { from { transform: translateX(-1px); } to { transform: translateX(1px); } }
  @keyframes pixel-heart { from { opacity: 0; transform: translateY(1px); } 40% { opacity: 1; } to { opacity: 0; transform: translateY(-2px); } }
}
</style>
