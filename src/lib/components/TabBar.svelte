<script lang="ts" module>
  export type TabId = 'pick' | 'palettes' | 'contrast' | 'page' | 'settings'
</script>

<script lang="ts">
  import Icon, { type IconName } from './Icon.svelte'

  let { active = $bindable() }: { active: TabId } = $props()

  const tabs: { id: TabId; label: string; icon: IconName }[] = [
    { id: 'pick', label: 'Pick', icon: 'eyedropper' },
    { id: 'palettes', label: 'Palettes', icon: 'palette' },
    { id: 'contrast', label: 'Contrast', icon: 'contrast' },
    { id: 'page', label: 'Page', icon: 'page' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ]

  let buttons: HTMLButtonElement[] = []

  function onkeydown(event: KeyboardEvent, index: number) {
    const last = tabs.length - 1
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + tabs.length) % tabs.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null
    if (next === null) return
    event.preventDefault()
    active = tabs[next].id
    buttons[next]?.focus()
  }
</script>

<div
  role="tablist"
  aria-label="Pixel Picker sections"
  class="flex shrink-0 border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900"
>
  {#each tabs as tab, index (tab.id)}
    {@const selected = active === tab.id}
    <button
      bind:this={buttons[index]}
      type="button"
      role="tab"
      id="tab-{tab.id}"
      aria-selected={selected}
      aria-controls="panel-{tab.id}"
      tabindex={selected ? 0 : -1}
      onclick={() => (active = tab.id)}
      onkeydown={(event) => onkeydown(event, index)}
      class={[
        'flex flex-1 flex-col items-center gap-0.5 border-b-2 pt-2 pb-1.5 text-[11px] font-medium',
        selected
          ? 'border-gray-900 text-gray-900 dark:border-white dark:text-white'
          : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white',
      ]}
    >
      <Icon name={tab.icon} class="h-[18px] w-[18px]" />
      {tab.label}
    </button>
  {/each}
</div>
