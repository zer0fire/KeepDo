<script setup lang="ts">
import { computed } from 'vue'
import { LockKeyhole } from '@lucide/vue'
import type { DemoCard } from '../../../shared/reward-demo'
import { rarityRules } from '../../../shared/reward-demo'
import CompanionAvatar from './CompanionAvatar.vue'

const props = defineProps<{ card: DemoCard; locked?: boolean; count?: number }>()
const rarity = computed(() => rarityRules.find(item => item.id === props.card.rarity)!)
</script>

<template>
  <article class="collectible-card" :class="{ 'card-locked': locked, 'card-legendary': card.rarity === 'UR' }" :style="{ '--card-base': card.colors[0], '--card-glow': card.colors[1], '--rarity': rarity.color }" :aria-label="`${card.name}，${card.rarity} ${rarity.name}，${locked ? '未收藏' : `已收藏 ${count || 1} 张`}`">
    <div class="card-top"><span>{{ card.theme }}</span><span class="card-rarity">{{ card.rarity }}</span></div>
    <div class="card-art" aria-hidden="true">
      <img v-if="card.imageUrl && !locked" :src="card.imageUrl" alt="" class="card-image" />
      <template v-else><div class="card-orbit" /><div class="card-orbit second" /><div class="card-character"><CompanionAvatar :look="card.companion" /></div><LockKeyhole v-if="locked" class="card-lock h-6 w-6" /><span class="card-star one">✦</span><span class="card-star two">✧</span><span class="card-star three">✦</span></template>
    </div>
    <div class="card-caption"><span class="card-number">{{ card.id.toUpperCase() }}</span><h3>{{ card.name }}</h3><p>{{ locked ? '等待与你相遇' : rarity.name + ' · ' + (count && count > 1 ? `已拥有 ${count} 张` : '成长收藏') }}</p></div>
  </article>
</template>

<style scoped>
.collectible-card { position: relative; isolation: isolate; display: flex; flex-direction: column; width: 100%; aspect-ratio: 2 / 3; overflow: hidden; border-radius: 1.15rem; border: 1px solid color-mix(in srgb, var(--card-glow) 55%, transparent); color: #fff; background: radial-gradient(ellipse at 50% 40%, color-mix(in srgb, var(--card-glow) 28%, transparent), transparent 60%), var(--card-base); box-shadow: inset 0 0 0 5px rgb(255 255 255 / 5%), 0 12px 28px -18px var(--card-glow); text-align: left; }
.collectible-card::after { content: ''; pointer-events: none; position: absolute; inset: 6px; border: 1px solid rgb(255 255 255 / 14%); border-radius: .85rem; }
.card-top { display: flex; align-items: center; justify-content: space-between; gap: .3rem; padding: 1rem 1rem 0; font-size: clamp(.55rem, 1.3vw, .65rem); letter-spacing: .08em; color: rgb(255 255 255 / 70%); }
.card-rarity { padding: .2rem .4rem; border: 1px solid rgb(255 255 255 / 30%); border-radius: .3rem; color: white; font-weight: 800; letter-spacing: .08em; }
.card-art { position: relative; display: flex; flex: 1; align-items: center; justify-content: center; min-height: 0; }
.card-character { z-index: 1; position: absolute; inset: -3% 6% -6%; }.card-lock { position: absolute; z-index: 2; bottom: 8%; right: 13%; color: #fff; filter: drop-shadow(0 0 4px #000); }
.card-orbit { position: absolute; width: 72%; aspect-ratio: 1; border: 1px solid color-mix(in srgb, var(--card-glow) 35%, transparent); border-radius: 50%; transform: rotate(-35deg) scaleY(.65); }
.card-orbit.second { transform: rotate(45deg) scaleY(.85); width: 65%; }
.card-star { position: absolute; color: var(--card-glow); font-size: .8rem; }.one { top: 18%; left: 20%; }.two { right: 16%; top: 40%; font-size: 1.3rem; }.three { left: 26%; bottom: 13%; font-size: .55rem; }
.card-caption { padding: 0 1rem 1.25rem; }.card-number { font-size: .5rem; letter-spacing: .15em; opacity: .5; }.card-caption h3 { margin-top: .35rem; font-size: clamp(.8rem, 2vw, 1.25rem); font-weight: 700; letter-spacing: .08em; }.card-caption p { margin-top: .4rem; font-size: .6rem; opacity: .65; }
.card-image { position: absolute; inset: 0; height: 100%; width: 100%; object-fit: cover; }
.card-locked { filter: saturate(.25); opacity: .6; }.card-locked .card-character { opacity: .55; }.card-legendary { border-color: #f9a8d4; }
</style>
