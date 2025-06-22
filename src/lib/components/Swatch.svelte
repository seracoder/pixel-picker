<script lang="ts">
  interface Props {
    color: string
    label: string
    onclick?: () => void
    selected?: boolean
    class?: string
  }
  let { color, label, onclick, selected = false, class: className = '' }: Props = $props()
</script>

<button
  type="button"
  {onclick}
  aria-label={label}
  title={label}
  aria-pressed={selected ? true : undefined}
  style:background-color={color}
  class={[
    'block w-full rounded-md ring-1 ring-black/15 transition-transform hover:scale-105 dark:ring-white/20',
    selected &&
      'ring-2 ring-offset-2 ring-offset-white !ring-gray-900 dark:ring-offset-gray-800 dark:!ring-white',
    className,
  ]}
></button>
