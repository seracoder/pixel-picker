<script lang="ts">
  import { BLACK, WHITE, hexToRgb, rgbToHex } from '../color/convert'
  import { contrastRatio, suggestForeground, wcag } from '../color/contrast'
  import { app } from '../state.svelte'
  import ColorField from './ColorField.svelte'
  import Icon from './Icon.svelte'

  let background = $state('#ffffff')

  const backgroundRgb = $derived(hexToRgb(background) ?? WHITE)
  const result = $derived(wcag(contrastRatio(app.rgb, backgroundRgb)))
  const suggestion = $derived(
    result.aaNormal ? null : suggestForeground(app.rgb, backgroundRgb, 4.5),
  )

  const checks = $derived([
    { label: 'Normal text, AA', need: '4.5', pass: result.aaNormal },
    { label: 'Normal text, AAA', need: '7', pass: result.aaaNormal },
    { label: 'Large text, AA', need: '3', pass: result.aaLarge },
    { label: 'Large text, AAA', need: '4.5', pass: result.aaaLarge },
    { label: 'Icons and UI parts', need: '3', pass: result.ui },
  ])

  function swap() {
    const text = app.current
    app.select(background)
    background = text
  }
</script>

<div class="space-y-3">
  <div
    class="rounded-xl p-4 ring-1 ring-black/10 dark:ring-white/15"
    style:background-color={background}
    style:color={app.current}
  >
    <p class="text-3xl leading-none font-bold">Aa</p>
    <p class="mt-2 text-base font-semibold">Large and bold sample text</p>
    <p class="mt-1 text-sm">The quick brown fox jumps over the lazy dog.</p>
  </div>

  <div class="flex items-baseline justify-between">
    <p class="text-3xl font-semibold tabular-nums">
      {result.ratio.toFixed(2)}<span class="text-lg text-gray-500 dark:text-gray-400">:1</span>
    </p>
    <p class="text-sm font-medium">
      {result.aaNormal ? 'Passes AA for body text' : 'Fails AA for body text'}
    </p>
  </div>

  <ul class="card divide-y divide-gray-100 !p-0 dark:divide-gray-700">
    {#each checks as check (check.label)}
      <li class="flex items-center gap-2 px-3 py-1.5 text-sm">
        <span class="flex-1">{check.label}</span>
        <span class="text-xs text-gray-600 dark:text-gray-300">needs {check.need}</span>
        <span
          class={[
            'inline-flex w-14 items-center justify-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
            check.pass
              ? 'bg-green-100 text-green-900 dark:bg-green-900/50 dark:text-green-100'
              : 'bg-red-100 text-red-900 dark:bg-red-900/50 dark:text-red-100',
          ]}
        >
          <Icon name={check.pass ? 'check' : 'x'} class="h-3 w-3" />
          {check.pass ? 'Pass' : 'Fail'}
        </span>
      </li>
    {/each}
  </ul>

  {#if suggestion}
    {@const hex = rgbToHex(suggestion)}
    <div class="card flex items-center gap-3">
      <span
        class="h-8 w-8 shrink-0 rounded-md ring-1 ring-black/15 dark:ring-white/20"
        style:background-color={hex}
        aria-hidden="true"
      ></span>
      <p class="min-w-0 flex-1 text-sm">
        Closest text color that passes AA: <span class="font-mono font-semibold">{hex}</span>
        ({contrastRatio(suggestion, backgroundRgb).toFixed(2)}:1)
      </p>
      <button type="button" class="btn !px-2.5 !py-1 text-xs" onclick={() => app.select(hex)}>
        Use it
      </button>
    </div>
  {/if}

  <ColorField
    label="Text color (your current color)"
    value={app.current}
    onchange={(h) => app.select(h)}
  />
  <ColorField label="Background" value={background} onchange={(h) => (background = h)} />

  <div class="flex gap-2">
    <button type="button" class="btn flex-1" onclick={swap}>
      <Icon name="swap" class="h-4 w-4" /> Swap
    </button>
    <button type="button" class="btn flex-1" onclick={() => (background = rgbToHex(WHITE))}>
      White background
    </button>
    <button type="button" class="btn flex-1" onclick={() => (background = rgbToHex(BLACK))}>
      Black
    </button>
  </div>
</div>
