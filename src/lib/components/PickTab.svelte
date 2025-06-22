<script lang="ts">
  import { app } from '../state.svelte'
  import ColorDisplay from './ColorDisplay.svelte'
  import ColorField from './ColorField.svelte'
  import Icon from './Icon.svelte'
  import RecentColors from './RecentColors.svelte'
</script>

<div class="space-y-3">
  <div>
    <button type="button" class="btn-primary" disabled={app.picking} onclick={() => app.pick()}>
      <Icon name="eyedropper" class="h-5 w-5" />
      {app.picking ? 'Picking…' : 'Pick a color from the screen'}
    </button>
    {#if app.pickError}
      <p role="alert" class="mt-2 flex items-start gap-1.5 text-sm text-red-700 dark:text-red-400">
        <Icon name="alert" class="mt-0.5 h-4 w-4 shrink-0" />
        {app.pickError}
      </p>
    {/if}
  </div>

  <ColorDisplay />

  <ColorField label="Or type a color" value={app.current} onchange={(hex) => app.adopt(hex)} />

  <RecentColors />
</div>
