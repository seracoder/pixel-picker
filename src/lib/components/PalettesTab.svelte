<script lang="ts">
  import { generateHarmonies, randomColor } from '../color/harmony'
  import { app } from '../state.svelte'
  import IconButton from './IconButton.svelte'
  import PaletteCard from './PaletteCard.svelte'

  const harmonies = $derived(generateHarmonies(app.rgb))
</script>

<div class="space-y-3">
  <div class="flex items-center gap-3">
    <span
      class="h-9 w-9 shrink-0 rounded-md ring-1 ring-black/15 dark:ring-white/20"
      style:background-color={app.current}
      aria-hidden="true"
    ></span>
    <div class="min-w-0 flex-1">
      <h2 class="text-sm font-semibold">Palettes from your color</h2>
      <p class="truncate font-mono text-xs text-gray-600 dark:text-gray-300">{app.current}</p>
    </div>
    <IconButton icon="dice" label="Try a random color" onclick={() => app.adopt(randomColor())} />
  </div>

  <p class="text-xs text-gray-600 dark:text-gray-300">
    Click a swatch to copy it in {app.settings.defaultFormat.toUpperCase()}. Change that format in
    Settings.
  </p>

  {#each harmonies as harmony (harmony.id)}
    <PaletteCard
      name={harmony.name}
      colors={harmony.colors}
      onsave={() => app.savePalette(`${harmony.name} ${app.current}`, harmony.colors)}
    />
  {/each}

  <h2 class="pt-2 text-sm font-semibold">Saved palettes</h2>
  {#each app.saved as palette (palette.id)}
    <PaletteCard
      name={palette.name}
      colors={palette.colors}
      ondelete={() => app.deletePalette(palette.id)}
    />
  {:else}
    <p class="text-sm text-gray-600 dark:text-gray-300">
      Use the bookmark button on any palette to keep it here.
    </p>
  {/each}
</div>
