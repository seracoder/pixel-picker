<script lang="ts">
  import { onMount } from 'svelte'
  import { COLOR_FORMATS, FORMAT_LABELS, isColorFormat } from '../color/format'
  import { app } from '../state.svelte'
  import type { Theme } from '../storage'

  const themes: { id: Theme; label: string }[] = [
    { id: 'system', label: 'System' },
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
  ]

  let shortcuts = $state<{ name: string; description: string; shortcut: string }[]>([])
  let confirming = $state<'recent' | 'saved' | null>(null)

  const version =
    typeof chrome !== 'undefined' && chrome.runtime?.getManifest
      ? chrome.runtime.getManifest().version
      : 'dev'

  onMount(async () => {
    if (typeof chrome === 'undefined' || !chrome.commands?.getAll) return
    const commands = await chrome.commands.getAll()
    shortcuts = commands
      .filter((c) => c.description)
      .map((c) => ({
        name: c.name ?? '',
        description: c.description ?? '',
        shortcut: c.shortcut || '',
      }))
  })

  function openShortcuts() {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })
    }
  }

  function confirmClear(kind: 'recent' | 'saved') {
    if (confirming !== kind) {
      confirming = kind
      return
    }
    if (kind === 'recent') void app.clearRecent()
    else app.clearPalettes()
    confirming = null
    app.notify(kind === 'recent' ? 'Recent colors cleared' : 'Saved palettes deleted')
  }
</script>

<div class="space-y-4">
  <section class="card">
    <h2 id="theme-heading" class="text-sm font-semibold">Theme</h2>
    <div
      role="radiogroup"
      aria-labelledby="theme-heading"
      class="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-900"
    >
      {#each themes as theme (theme.id)}
        <label
          class={[
            'cursor-pointer rounded-md py-1 text-center text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-500',
            app.settings.theme === theme.id
              ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
              : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white',
          ]}
        >
          <input
            type="radio"
            name="theme"
            value={theme.id}
            class="sr-only"
            checked={app.settings.theme === theme.id}
            onchange={() => app.updateSettings({ theme: theme.id })}
          />
          {theme.label}
        </label>
      {/each}
    </div>
  </section>

  <section class="card space-y-3">
    <div>
      <label for="default-format" class="text-sm font-semibold">Default copy format</label>
      <p class="mt-0.5 text-xs text-gray-600 dark:text-gray-300">
        Used when you click a palette swatch or copy automatically.
      </p>
      <select
        id="default-format"
        class="field mt-1.5"
        value={app.settings.defaultFormat}
        onchange={(event) => {
          const value = event.currentTarget.value
          if (isColorFormat(value)) app.updateSettings({ defaultFormat: value })
        }}
      >
        {#each COLOR_FORMATS as format (format)}
          <option value={format}>{FORMAT_LABELS[format]}</option>
        {/each}
      </select>
    </div>

    <label class="flex cursor-pointer items-start gap-2.5">
      <input
        type="checkbox"
        class="mt-0.5 h-4 w-4 shrink-0 accent-gray-900 dark:accent-white"
        checked={app.settings.autoCopy}
        onchange={(event) => app.updateSettings({ autoCopy: event.currentTarget.checked })}
      />
      <span>
        <span class="block text-sm font-medium">Copy a color as soon as I pick it</span>
        <span class="block text-xs text-gray-600 dark:text-gray-300">
          Works for the popup, the keyboard shortcut and the right-click menu.
        </span>
      </span>
    </label>
  </section>

  <section class="card">
    <h2 class="text-sm font-semibold">Keyboard shortcuts</h2>
    {#if shortcuts.length}
      <ul class="mt-1.5 space-y-1">
        {#each shortcuts as item (item.name)}
          <li class="flex items-center justify-between gap-2 text-sm">
            <span>{item.description}</span>
            {#if item.shortcut}
              <kbd
                class="rounded border border-gray-300 bg-gray-50 px-1.5 py-0.5 font-mono text-xs dark:border-gray-600 dark:bg-gray-900"
              >
                {item.shortcut}
              </kbd>
            {:else}
              <span class="text-xs text-gray-600 dark:text-gray-300">Not set</span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
    <p class="mt-2 text-xs text-gray-600 dark:text-gray-300">
      You can also right-click any page and choose “Pick color from page”.
    </p>
    <button type="button" class="btn mt-2 w-full" onclick={openShortcuts}>Change shortcuts</button>
  </section>

  <section class="card space-y-2">
    <h2 class="text-sm font-semibold">Your data</h2>
    <p class="text-xs text-gray-600 dark:text-gray-300">
      Colors, palettes and settings stay in this browser. Pixel Picker never sends anything
      anywhere.
    </p>
    <div class="flex gap-2">
      <button type="button" class="btn flex-1" onclick={() => confirmClear('recent')}>
        {confirming === 'recent' ? 'Click again to confirm' : 'Clear recent colors'}
      </button>
      <button type="button" class="btn flex-1" onclick={() => confirmClear('saved')}>
        {confirming === 'saved' ? 'Click again to confirm' : 'Delete saved palettes'}
      </button>
    </div>
  </section>

  <p class="pb-1 text-center text-xs text-gray-600 dark:text-gray-300">Pixel Picker {version}</p>
</div>
