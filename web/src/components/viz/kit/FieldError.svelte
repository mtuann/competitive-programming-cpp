<script lang="ts">
	/**
	 * The message of a rejected input. `role="alert"` makes a screen reader say it when it appears; give it an `id` and
	 * the field `aria-describedby` with that id, so the message is read again with the field:
	 *   const uid = $props.id();
	 *   <input aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} />
	 *   {#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	 */
	import type { Snippet } from 'svelte';
	let { id, children }: { id?: string; children: Snippet } = $props();
</script>

<p class="cpv-error" role="alert" {id}>{@render children()}</p>
