<script lang="ts">
  import { onMount } from 'svelte'
  import { app } from './lib/state.svelte'
  import { applyTheme } from './lib/theme'
  import TabBar, { type TabId } from './lib/components/TabBar.svelte'
  import Toast from './lib/components/Toast.svelte'
  import PickTab from './lib/components/PickTab.svelte'
  import PalettesTab from './lib/components/PalettesTab.svelte'
  import ContrastTab from './lib/components/ContrastTab.svelte'
  import PageTab from './lib/components/PageTab.svelte'
  import SettingsTab from './lib/components/SettingsTab.svelte'

  let tab = $state<TabId>('pick')

  onMount(() => {
    let stop = () => {}
    void app.init().then((cleanup) => (stop = cleanup))
    return () => stop()
  })

  $effect(() => applyTheme(app.settings.theme))
</script>

<div
  class="relative flex h-[560px] w-[360px] flex-col bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100"
>
  <TabBar bind:active={tab} />
  <div
    id="panel-{tab}"
    role="tabpanel"
    aria-labelledby="tab-{tab}"
    tabindex="-1"
    class="flex-1 overflow-y-auto p-4"
  >
    {#if tab === 'pick'}
      <PickTab />
    {:else if tab === 'palettes'}
      <PalettesTab />
    {:else if tab === 'contrast'}
      <ContrastTab />
    {:else if tab === 'page'}
      <PageTab />
    {:else}
      <SettingsTab />
    {/if}
  </div>
  <Toast />
</div>
