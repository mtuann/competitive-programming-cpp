import type { Lang } from '../../kit/types';
import type { Mark } from '../../kit/marks';

export const recursionLegend: Record<Lang, Partial<Record<Mark, string>>> = {
	en: {
		active: 'running call',
		visited: 'waiting on the stack',
		done: 'returned (value below)',
		candidate: 'answered from memo',
		bad: 'pruned',
		muted: 'not called yet',
	},
	vi: {
		active: 'lời gọi đang chạy',
		visited: 'đang chờ trên ngăn xếp',
		done: 'đã trả về (giá trị bên dưới)',
		candidate: 'lấy từ bảng nhớ (memo)',
		bad: 'bị cắt tỉa',
		muted: 'chưa được gọi',
	},
};

export const recursionText = {
	en: { stack: 'Call stack (top = running)', empty: 'empty: all calls returned', tree: 'Recursion tree', memo: 'memo' },
	vi: { stack: 'Ngăn xếp lời gọi (trên cùng = đang chạy)', empty: 'rỗng: mọi lời gọi đã trả về', tree: 'Cây đệ quy', memo: 'bảng nhớ (memo)' },
} satisfies Record<Lang, Record<string, string>>;
