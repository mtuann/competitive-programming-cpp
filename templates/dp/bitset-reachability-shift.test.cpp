// Stress test: DynamicBitsetReachability (one shift per item, and add_copies / subset_sums with binary
// splitting) against a plain bool subset-sum DP; bounds around the 64-bit word border; std::bitset agrees.
#define main template_demo_main
#include "bitset-reachability-shift.cpp"
#undef main

#include <bitset>
#include <cassert>
#include <random>

mt19937_64 rng(1706);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// Plain O(n * S) boolean DP, one item at a time, downward loop.
vector<char> plain(const vector<int> &weights, int max_sum) {
    vector<char> r(max_sum + 1, 0);
    r[0] = 1;
    for (int w : weights) {
        if (w <= 0 || w > max_sum) continue;
        for (int x = max_sum; x >= w; --x)
            if (r[x - w]) r[x] = 1;
    }
    return r;
}

void same(const DynamicBitsetReachability &b, const vector<char> &r) {
    int S = (int)r.size() - 1;
    assert(b.max_index == S);
    for (int x = 0; x <= S; ++x) assert(b.test(x) == (bool)r[x]);
    assert(!b.test(-1) && !b.test(S + 1));
    // no garbage above max_index inside the last word
    int used = S % 64 + 1;
    if (used < 64) assert((b.words.back() >> used) == 0);
}

int main() {
    // 1. Demo values.
    {
        DynamicBitsetReachability b(10);
        for (int w : {2, 3, 5}) b.or_shift_left(w);
        assert((b.reachable_values(1) == vector<int>{2, 3, 5, 7, 8, 10}));
        assert((subset_sums({1, 1, 1, 1, 1, 10}, 15).reachable_values(1) ==
                vector<int>{1, 2, 3, 4, 5, 10, 11, 12, 13, 14, 15}));
        assert(b.reachable_values(0).front() == 0);
    }
    // 2. Word border: bounds 0, 1, 63, 64, 65, 127, 128, 191, 192 and shifts that are multiples of 64.
    for (int S : {0, 1, 62, 63, 64, 65, 127, 128, 129, 191, 192, 255, 256}) {
        for (int w : {1, 63, 64, 65, 127, 128, 129, 200}) {
            vector<int> ws = {w, w, 1, w + 1, 3};
            DynamicBitsetReachability b(S);
            for (int x : ws) b.or_shift_left(x);
            same(b, plain(ws, S));
            same(subset_sums(ws, S), plain(ws, S));
        }
    }
    // 3. Binary splitting represents exactly the counts 0..c (weight 1, room for more).
    for (int c = 0; c <= 300; ++c) {
        DynamicBitsetReachability b(400);
        b.add_copies(1, c);
        for (int x = 0; x <= 400; ++x) assert(b.test(x) == (x <= c));
        // number of pieces = ceil(log2(c + 1))
        int pieces = 0;
        for (long long p = 1, left = c; left > 0; p *= 2) left -= min(p, left), ++pieces;
        int expect = 0;
        while ((1LL << expect) < c + 1) ++expect;
        assert(pieces == expect);
    }
    // 4. The wrong split 1, 2, 4 (no remainder) for c = 5 reaches 6 and 7; the right one does not.
    {
        DynamicBitsetReachability good(15), bad(15);
        good.add_copies(1, 5);
        good.or_shift_left(10);
        for (int p : {1, 2, 4}) bad.or_shift_left(p);
        bad.or_shift_left(10);
        assert(!good.test(6) && !good.test(7) && bad.test(6) && bad.test(7));
    }
    // 5. Ignored weights: 0, negative, larger than max_sum.
    {
        DynamicBitsetReachability b(20);
        b.or_shift_left(0);
        b.or_shift_left(-3);
        b.or_shift_left(21);
        assert(b.reachable_values(0) == vector<int>{0});
        same(subset_sums({0, -1, 21, 30, 4}, 20), plain({0, -1, 21, 30, 4}, 20));
    }
    // 6. Random multisets: subset_sums == one shift per item == plain DP; many equal weights.
    for (int it = 0; it < 3000; ++it) {
        int S = (int)rnd(0, it % 3 == 0 ? 300 : 1000);
        int n = (int)rnd(0, 40);
        int hi = (int)rnd(1, it % 2 ? 6 : 400);
        vector<int> ws(n);
        for (int &w : ws) w = (int)rnd(0, hi);
        DynamicBitsetReachability one(S);
        for (int w : ws) one.or_shift_left(w);
        vector<char> r = plain(ws, S);
        same(one, r);
        same(subset_sums(ws, S), r);
    }
    // 7. Component-size shape: weights sum to S exactly, so the top bit S is always reachable.
    for (int it = 0; it < 500; ++it) {
        int S = (int)rnd(1, 2000), left = S;
        vector<int> ws;
        while (left > 0) {
            int w = (int)min<long long>(left, rnd(1, it % 2 ? 5 : 60));
            ws.push_back(w);
            left -= w;
        }
        DynamicBitsetReachability b = subset_sums(ws, S);
        assert(b.test(S) && b.test(0));
        same(b, plain(ws, S));
    }
    // 8. std::bitset gives the same row (fixed size, bits above S cleared before comparing).
    for (int it = 0; it < 300; ++it) {
        const int N = 1024;
        int S = (int)rnd(0, N - 1);
        vector<int> ws(rnd(0, 30));
        for (int &w : ws) w = (int)rnd(1, 200);
        bitset<N> sb;
        sb[0] = 1;
        for (int w : ws) sb |= sb << w;
        DynamicBitsetReachability b(S);
        for (int w : ws) b.or_shift_left(w);
        for (int x = 0; x <= S; ++x) assert(sb[x] == b.test(x));
    }
    // 9. Large run: 1e5 ones -> every sum 0..1e5; 17 pieces.
    {
        vector<int> ws(100000, 1);
        DynamicBitsetReachability b = subset_sums(ws, 100000);
        for (int x = 0; x <= 100000; ++x) assert(b.test(x));
    }
    cout << "bitset-reachability-shift: all tests passed\n";
    return 0;
}
