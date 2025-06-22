<script lang="ts">
  import { readableTextColor } from '../color/contrast'
  import { rgbToHex } from '../color/convert'
  import { COLOR_FORMATS, FORMAT_LABELS, formatColor } from '../color/format'
  import { nearestColorName } from '../color/names'
  import { app } from '../state.svelte'
  import Icon from './Icon.svelte'

  const textColor = $derived(rgbToHex(readableTextColor(app.rgb)))
  const named = $derived(nearestColorName(app.rgb))
  // The person's preferred format goes first.
  const formats = $derived([
    app.settings.defaultFormat,
    ...COLOR_FORMATS.filter((f) => f !== app.settings.defaultFormat),
  ])
</script>

<section
  aria-label="Current color"
  class="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
>
  <div class="px-4 py-4" style:background-color={app.current} style:color={textColor}>
    <p class="font-mono text-2xl font-semibold tracking-tight">{app.current}</p>
    <p class="mt-0.5 text-sm">{named.exact ? named.name : `Close to ${named.name}`}</p>
  </div>
  <ul class="divide-y divide-gray-100 dark:divide-gray-700">
    {#each formats as format (format)}
      {@const value = formatColor(app.rgb, format)}
      <li>
        <button
          type="button"
          onclick={() => app.copy(value, FORMAT_LABELS[format])}
          class="group flex w-full items-center gap-3 px-4 py-1.5 text-left hover:bg-gray-50 dark:hover:bg-gray-700/60"
          aria-label="Copy {FORMAT_LABELS[format]}: {value}"
        >
          <span class="w-11 shrink-0 text-xs font-medium text-gray-500 dark:text-gray-400">
            {FORMAT_LABELS[format]}
          </span>
          <span class="min-w-0 flex-1 truncate font-mono text-sm">{value}</span>
          <Icon
            name="copy"
            class="h-4 w-4 shrink-0 text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-200"
          />
        </button>
      </li>
    {/each}
  </ul>
</section>
