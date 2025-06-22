<script lang="ts">
  import { scanPage } from '../pick'
  import type { PagePaletteResult } from '../../page/palette'
  import { app } from '../state.svelte'
  import Icon from './Icon.svelte'
  import PaletteCard from './PaletteCard.svelte'

  let scanning = $state(false)
  let result = $state<PagePaletteResult | null>(null)
  let error = $state<string | null>(null)

  async function scan() {
    scanning = true
    error = null
    const outcome = await scanPage()
    if (outcome.ok) result = outcome.result
    else error = outcome.message
    scanning = false
  }

  const hexes = $derived(result?.colors.map((c) => c.hex) ?? [])
</script>

<div class="space-y-3">
  <div>
    <h2 class="text-sm font-semibold">Colors on this page</h2>
    <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
      Scans the tab you’re looking at and lists its most prominent colors. Nothing leaves your
      device.
    </p>
  </div>

  <button type="button" class="btn-primary" disabled={scanning} onclick={scan}>
    <Icon name="page" class="h-5 w-5" />
    {scanning ? 'Scanning…' : result ? 'Scan again' : 'Scan this page'}
  </button>

  {#if error}
    <p role="alert" class="flex items-start gap-1.5 text-sm text-red-700 dark:text-red-400">
      <Icon name="alert" class="mt-0.5 h-4 w-4 shrink-0" />
      {error}
    </p>
  {/if}

  {#if result}
    {#if hexes.length}
      <p class="text-xs text-gray-600 dark:text-gray-300">
        Looked at {result.scanned} elements, most prominent first. Click a color to use it.
      </p>
      <PaletteCard
        name="Page colors"
        colors={hexes}
        onsave={() => app.savePalette('Page colors', hexes)}
        onselect={(hex) => app.select(hex)}
      />
    {:else}
      <p class="text-sm text-gray-600 dark:text-gray-300">
        No visible colors were found on this page.
      </p>
    {/if}
  {/if}
</div>
