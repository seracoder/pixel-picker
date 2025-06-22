<script lang="ts">
  import { EXPORT_FORMATS, exportPalette, type ExportFormat } from '../color/export'
  import { app } from '../state.svelte'
  import IconButton from './IconButton.svelte'
  import Swatch from './Swatch.svelte'

  interface Props {
    name: string
    colors: string[]
    /** Shows a "save" button. */
    onsave?: () => void
    /** Shows a "delete" button. */
    ondelete?: () => void
    /** When set, clicking a swatch uses that color; otherwise it copies it. */
    onselect?: (hex: string) => void
  }
  let { name, colors, onsave, ondelete, onselect }: Props = $props()

  const uid = $props.id()

  function exportAs(event: Event & { currentTarget: HTMLSelectElement }) {
    const format = event.currentTarget.value as ExportFormat | ''
    event.currentTarget.value = ''
    if (!format) return
    const label = EXPORT_FORMATS.find((f) => f.id === format)?.label ?? format
    void app.copy(exportPalette(name, colors, format), `${name} as ${label}`)
  }
</script>

<section class="card" aria-labelledby="{uid}-title">
  <div class="mb-2 flex items-center gap-1">
    <h3 id="{uid}-title" class="mr-auto min-w-0 truncate text-sm font-medium">{name}</h3>
    <select
      aria-label="Export {name} as"
      onchange={exportAs}
      class="h-7 max-w-[92px] rounded-md border border-gray-300 bg-white px-1.5 text-xs text-gray-700 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200"
    >
      <option value="">Export…</option>
      {#each EXPORT_FORMATS as format (format.id)}
        <option value={format.id}>{format.label}</option>
      {/each}
    </select>
    <IconButton
      icon="copy"
      label="Copy {name} colors"
      onclick={() => app.copy(colors.join(', '), `${name} colors`)}
    />
    {#if onsave}
      <IconButton icon="bookmark" label="Save {name}" onclick={onsave} />
    {/if}
    {#if ondelete}
      <IconButton icon="trash" label="Delete {name}" onclick={ondelete} />
    {/if}
  </div>
  <ul class={colors.length > 6 ? 'grid grid-cols-6 gap-1.5' : 'flex gap-1.5'}>
    {#each colors as color, index (index)}
      <li class="min-w-0 flex-1">
        <Swatch
          {color}
          label={onselect ? `Use ${color}` : `Copy ${color}`}
          onclick={() => (onselect ? onselect(color) : app.copyColor(color))}
          class="h-10"
        />
        <span
          class="mt-1 block truncate text-center font-mono text-[10px] text-gray-600 dark:text-gray-300"
        >
          {color}
        </span>
      </li>
    {/each}
  </ul>
</section>
