/**
 * Donation channels for the Support page (docs/support) and the footer link.
 *
 * A channel with `live: false` is shown as "opening soon" with no link, so the site never links to a sponsor
 * page that does not exist yet. When the account is ready, fill in the URL and set `live: true`.
 */
export const SUPPORT = {
	/** Readers in Vietnam: bank transfer by VietQR (Napas 247). The QR image is public/support/vietqr.png. */
	bank: {
		bank: 'Techcombank',
		holder: 'NGUYEN MINH TUAN',
		account: '7979 3979 7979',
		/** Suggested transfer note, so the owner can tell site donations apart. */
		memo: 'CP CPP',
		qr: 'support/vietqr.png',
	},
	/** Readers abroad, main channel: GitHub Sponsors (cards, monthly or one-time). */
	github: {
		url: 'https://github.com/sponsors/mtuann',
		live: false,
	},
	/** Readers abroad, second channel: Ko-fi through PayPal (one-time, no account needed). */
	kofi: {
		url: '',
		live: false,
	},
} as const;
