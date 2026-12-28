<script lang="ts">
	/** Expected value DP on a small Roulettes instance (dp-table engine), running expected_value_dp from templates/dp/expected-value-dp.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, formatInstance, legend, LIMITS, messages, parseInstance, wheelsDp } from './wheels';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: 'M; then one group per wheel: cost faces… (e.g. 4; 1 1 2; 1 0 3)',
			err: `Enter M (1..${LIMITS.mMax}), then 1..${LIMITS.wheelsMax} wheels separated by ";": a cost 1..${LIMITS.costMax} and 1..${LIMITS.facesMax} faces in 0..M, at least one face positive.`,
			note: 'Column x = points so far (capped at M). Row E_A, E_B, … = the expected cost when you play that wheel now and play optimally afterwards; last row E = the minimum. A face 0 keeps you at x: the self-loop, solved per wheel by rest / (1 − stay).',
		},
		vi: {
			input: 'M; rồi mỗi vòng quay một nhóm: giá các mặt… (ví dụ 4; 1 1 2; 1 0 3)',
			err: `Nhập M (1..${LIMITS.mMax}), rồi 1..${LIMITS.wheelsMax} vòng quay cách nhau bởi ";": giá 1..${LIMITS.costMax} và 1..${LIMITS.facesMax} mặt trong 0..M, ít nhất một mặt dương.`,
			note: 'Cột x = số điểm đã có (chặn ở M). Hàng E_A, E_B, … = chi phí kỳ vọng nếu bạn quay vòng đó bây giờ rồi chơi tối ưu về sau; hàng cuối E = giá trị nhỏ nhất. Mặt 0 giữ bạn ở x: vòng tự thân, được giải cho từng vòng quay bằng rest / (1 − stay).',
		},
	};
	const text = $derived(T[lang]);
	const EX = formatInstance(EXAMPLE);
	let raw = $state(EX);
	let input = $state(EXAMPLE);
	let error = $state(false);
	const steps = $derived(collect(wheelsDp(input, lang)));
	const hashInput = $derived(formatInstance(input).replace(/; /g, '|').replace(/ /g, ','));

	function apply(s = raw) {
		const got = parseInstance(s);
		error = got === null;
		if (got) {
			input = got;
			raw = formatInstance(got);
		}
	}
	function restore(s: string) {
		const t = s.replace(/\|/g, '; ').replace(/,/g, ' ');
		if (parseInstance(t)) apply(t);
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const m = 2 + r(LIMITS.mMax - 1);
		const W = 2 + r(LIMITS.wheelsMax - 1);
		const groups = Array.from({ length: W }, () => {
			const faces = Array.from({ length: 2 + r(LIMITS.facesMax - 1) }, () => (r(3) === 0 ? 0 : 1 + r(m)));
			if (!faces.some((f) => f > 0)) faces[0] = 1 + r(m);
			return [1 + r(LIMITS.costMax), ...faces].join(' ');
		});
		apply([String(m), ...groups].join('; '));
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="expected-value" {hashInput} onhashinput={restore} note={text.note} legend={legend[lang]}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.input})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EX)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
