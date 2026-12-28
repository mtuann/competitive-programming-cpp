<script lang="ts" generics="S">
	/**
	 * The one step-player shell of the visualizer engines: kit/Player plus locale lookup, the share link
	 * (`#<hashKey>=<input>~<step>`, see hash.ts) restored on mount and on `hashchange`, and the copy-link button.
	 * Engines that build their own controls use this directly; field-based demos use DemoPlayer.svelte.
	 */
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import Player from '../Player.svelte';
	import { playerLabels } from '../labels';
	import type { Lang, Messages, Step } from '../types';
	import { clampIndex } from './code';
	import { decodeHash, encodeHash, shareUrl } from './hash';

	interface Props {
		steps: Step<S>[];
		code: string;
		/** Both locales; the player picks `lang`. */
		messages: Messages;
		lang?: Lang;
		/** Enables the share button and restores `#<hashKey>=...` on load. Unique per page. */
		hashKey?: string;
		/** The current input as one short string, or as parts (field texts) joined by `~` in the link. */
		hashInput?: string | string[];
		/** Called on load with the input from a shared link (whole string and parts); the page validates it. */
		onhashinput?: (input: string, parts: string[] | null) => void;
		initialIndex?: number;
		visual: Snippet<[S, Step<S>]>;
		/** Page controls (inputs, Random, Example) above the drawing. */
		controls?: Snippet;
		/** Hide `controls`; playback, code panel and the share link stay. */
		readonly?: boolean;
		onindex?: (index: number) => void;
	}

	let { steps, code, messages, lang = 'en', hashKey, hashInput = '', onhashinput, initialIndex = 0, visual, controls, readonly = false, onindex }: Props = $props();

	const labels = $derived(playerLabels[lang]);
	/** Step restored from a shared link; wins over `initialIndex`. */
	let restoredStart = $state<number | null>(null);
	let playerKey = $state(0);
	let current = 0;

	function restore() {
		if (!hashKey) return;
		const parsed = decodeHash(location.hash, hashKey);
		if (!parsed) return;
		if ((parsed.input || parsed.parts?.some(Boolean)) && onhashinput) onhashinput(parsed.input, parsed.parts);
		// steps may have changed through onhashinput; clamp against the newest list on the next tick
		queueMicrotask(() => {
			// a link whose input cannot be decoded shows the default example from its start
			restoredStart = parsed.parts ? clampIndex(parsed.step, steps.length) : 0;
			playerKey += 1;
		});
	}

	// On load, and when a link to another example of this page is opened or pasted while the page is open.
	// share() uses replaceState, which fires no hashchange.
	onMount(() => {
		restore();
		addEventListener('hashchange', restore);
		return () => removeEventListener('hashchange', restore);
	});

	async function share(): Promise<boolean> {
		if (!hashKey) return false;
		const url = shareUrl(encodeHash(hashKey, hashInput, current));
		history.replaceState(null, '', url);
		try {
			await navigator.clipboard.writeText(url);
			return true;
		} catch {
			return false; // clipboard may be unavailable; the URL bar still has the link
		}
	}
</script>

{#key playerKey}
	<Player
		{steps}
		{code}
		messages={messages[lang]}
		{labels}
		initialIndex={restoredStart ?? initialIndex}
		onindex={(k) => {
			current = k;
			onindex?.(k);
		}}
		onshare={hashKey ? share : undefined}
		shareKey={hashKey}
		controls={controls && !readonly ? controls : undefined}
		{visual}
	/>
{/key}
