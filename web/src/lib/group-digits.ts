/** 10485760 -> "10 485 760": groups of three digits, joined by no-break spaces (EN and VI pages). */
export const groupDigits = (n: number | bigint): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
