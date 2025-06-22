<script lang="ts">
  import { app } from '../state.svelte'
  import Icon from './Icon.svelte'
  import Swatch from './Swatch.svelte'
</script>

<section aria-labelledby="recent-heading" class="card">
  <div class="mb-2 flex items-center justify-between">
    <h2 id="recent-heading" class="text-sm font-semibold">Recent</h2>
    {#if app.recent.length}
      <button
        type="button"
        onclick={() => app.clearRecent()}
        class="rounded px-1 text-xs font-medium text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
      >
        Clear
      </button>
    {/if}
  </div>

  {#if app.recent.length}
    <ul class="grid grid-cols-9 gap-1.5">
      {#each app.recent as color (color)}
        <li class="group relative">
          <Swatch
            {color}
            label="Use {color}"
            selected={color === app.current}
            onclick={() => app.select(color)}
            class="aspect-square"
          />
          <button
            type="button"
            onclick={() => app.removeRecent(color)}
            aria-label="Remove {color} from recent colors"
            class="absolute -top-1 -right-1 hidden h-4 w-4 items-center justify-center rounded-full bg-gray-900 text-white group-focus-within:flex group-hover:flex dark:bg-white dark:text-gray-900"
          >
            <Icon name="x" class="h-2.5 w-2.5" />
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="text-sm text-gray-600 dark:text-gray-300">
      Nothing here yet. Pick a color and it will show up so you can come back to it.
    </p>
  {/if}
</section>
