<script lang="ts">
	// Progressive enhancement for GlossaryTable.astro: the table is already in the page; this
	// island only hides the rows (and letter groups) that do not match the query.
	import { onMount } from 'svelte';
	import { matches, type Lang } from './glossary';
	import { STRINGS } from './strings';

	interface Props {
		lang: Lang;
		tableId: string;
		total: number;
	}
	let { lang, tableId, total }: Props = $props();
	const t = $derived(STRINGS[lang]);

	let mounted = $state(false);
	let query = $state('');
	let shown = $state(0);
	let applied = '';
	let inputEl: HTMLInputElement | undefined = $state();

	const inputId = $derived(`${tableId}-filter`);
	const hintId = $derived(`${tableId}-hint`);

	function apply(q: string) {
		const table = document.getElementById(tableId);
		if (!table) return;
		let count = 0;
		for (const group of table.querySelectorAll<HTMLElement>('[data-glossary-group]')) {
			let inGroup = 0;
			for (const row of group.querySelectorAll<HTMLElement>('[data-glossary-row]')) {
				const ok = matches(row.dataset.q ?? '', q);
				row.hidden = !ok;
				if (ok) inGroup++;
			}
			group.hidden = inGroup === 0;
			count += inGroup;
			const jump = document.querySelector<HTMLAnchorElement>(`[data-glossary-jump="${group.id}"]`);
			if (jump) {
				if (inGroup === 0) {
					jump.setAttribute('aria-disabled', 'true');
					jump.setAttribute('title', t.noMatchLetter);
					jump.tabIndex = -1;
				} else {
					jump.removeAttribute('aria-disabled');
					jump.removeAttribute('title');
					jump.removeAttribute('tabindex');
				}
			}
		}
		shown = count;
		applied = q;
		const url = new URL(window.location.href);
		if (q.trim()) url.searchParams.set('q', q);
		else url.searchParams.delete('q');
		history.replaceState(history.state, '', url);
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && query) {
			e.preventDefault();
			query = '';
		}
	}

	onMount(() => {
		query = new URL(window.location.href).searchParams.get('q') ?? '';
		shown = total;
		mounted = true;
	});

	$effect(() => {
		const q = query;
		if (mounted && q !== applied) apply(q);
	});
</script>

<div class="gf" hidden={!mounted}>
	<label for={inputId}>{t.filterLabel}</label>
	<div class="gf__row">
		<input
			id={inputId}
			type="search"
			autocomplete="off"
			spellcheck="false"
			aria-describedby={hintId}
			aria-controls={tableId}
			bind:this={inputEl}
			bind:value={query}
			onkeydown={onKeydown}
		/>
		<button type="button" onclick={() => {
				query = '';
				inputEl?.focus();
			}} disabled={!query}>{t.clear}</button>
	</div>
	<p id={hintId} class="gf__hint">{t.filterHint}</p>
	<p class="gf__count" role="status" aria-live="polite">
		{shown === 0 && query.trim() ? t.none : t.shown(shown, total)}
	</p>
</div>

<style>
	.gf {
		display: grid;
		gap: 0.3rem;
		margin-bottom: 0.5rem;
	}
	.gf[hidden] {
		display: none;
	}
	label {
		font-weight: 600;
		color: var(--sl-color-white);
	}
	.gf__row {
		display: flex;
		gap: 0.5rem;
	}
	input {
		flex: 1;
		min-width: 0;
		font: inherit;
		padding: 0.4rem 0.6rem;
		border: 1px solid var(--sl-color-gray-4);
		border-radius: 0.3rem;
		background: var(--sl-color-bg);
		color: var(--sl-color-text);
	}
	input:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--sl-color-accent);
		outline-offset: 1px;
	}
	button {
		font: inherit;
		padding: 0.4rem 0.8rem;
		border: 1px solid var(--sl-color-gray-4);
		border-radius: 0.3rem;
		background: var(--sl-color-gray-6);
		color: var(--sl-color-text);
		cursor: pointer;
	}
	button:disabled {
		cursor: default;
		opacity: 0.6;
	}
	.gf__hint,
	.gf__count {
		margin: 0;
		font-size: var(--sl-text-sm);
		color: var(--sl-color-gray-2);
	}
	.gf__count {
		font-weight: 600;
	}
</style>
