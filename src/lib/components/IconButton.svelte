<script lang="ts">
  import Icon, { type IconName } from './Icon.svelte'

  interface Props {
    icon: IconName
    label: string
    onclick: () => void
    class?: string
  }
  let { icon, label, onclick, class: className = '' }: Props = $props()
</script>

<button type="button" {onclick} aria-label={label} title={label} class="icon-btn {className}">
  <Icon name={icon} class="h-4 w-4" />
</button>
