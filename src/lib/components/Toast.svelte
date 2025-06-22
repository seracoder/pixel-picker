<script lang="ts">
  import { app } from '../state.svelte'
</script>

<!-- Always in the DOM so screen readers announce changes to it. -->
<div
  role="status"
  aria-live="polite"
  class="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center"
>
  {#if app.toast}
    {#key app.toast.id}
      <div
        class="animate-toast-in max-w-[320px] truncate rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white shadow-lg dark:bg-white dark:text-gray-900"
      >
        {app.toast.message}
      </div>
    {/key}
  {/if}
</div>
