<script lang="ts">
  import { rgbToHex } from '../color/convert'
  import { parseColor } from '../color/parse'

  interface Props {
    label: string
    /** Current value as #rrggbb. */
    value: string
    /** Called with a normalised #rrggbb once the person commits a valid color. */
    onchange: (hex: string) => void
    placeholder?: string
  }
  let { label, value, onchange, placeholder = '#1e90ff, rgb(30 144 255), tomato' }: Props = $props()

  const uid = $props.id()

  // While typing we keep a draft; it is dropped on commit or when the field loses focus.
  let draft = $state<string | null>(null)

  const text = $derived(draft ?? value)
  const parsed = $derived(draft === null ? null : parseColor(draft))
  const invalid = $derived(draft !== null && draft.trim() !== '' && parsed === null)
  const preview = $derived(parsed ? rgbToHex(parsed) : value)

  function commit() {
    if (draft !== null && parsed) onchange(rgbToHex(parsed))
    draft = null
  }
</script>

<div>
  <label for="{uid}-input" class="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
    {label}
  </label>
  <div class="flex items-center gap-2">
    <span
      class="h-9 w-9 shrink-0 rounded-md ring-1 ring-black/15 dark:ring-white/20"
      style:background-color={preview}
      aria-hidden="true"
    ></span>
    <input
      id="{uid}-input"
      type="text"
      class="field min-w-0 flex-1 font-mono"
      value={text}
      {placeholder}
      spellcheck="false"
      autocomplete="off"
      aria-invalid={invalid}
      aria-describedby={invalid ? `${uid}-error` : undefined}
      oninput={(event) => (draft = event.currentTarget.value)}
      onkeydown={(event) => {
        if (event.key === 'Enter') commit()
        if (event.key === 'Escape') draft = null
      }}
      onblur={commit}
    />
  </div>
  {#if invalid}
    <p id="{uid}-error" role="alert" class="mt-1 text-xs text-red-700 dark:text-red-400">
      That doesn’t look like a color. Try a hex code, rgb(), hsl() or a CSS name.
    </p>
  {/if}
</div>
