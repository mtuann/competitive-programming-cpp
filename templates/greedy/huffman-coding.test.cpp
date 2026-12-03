// Stress test: huffman_cost and build_huffman_codes against a subset DP over all binary merge trees
// (n <= 9), plus the page's numbers: the classic example (cost 224, the printed codes), ties, one symbol,
// a total far beyond 2^31.
#define main template_demo_main
#include "huffman-coding.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <climits>
#include <random>

// best[S] = cheapest way to build one tree over the symbols in S = sum(S) + min over splits S = A | B.
long long brute_cost(const vector<long long>& w) {
    int n = w.size();
    vector<long long> sum(1 << n, 0), best(1 << n, LLONG_MAX);
    for (int s = 1; s < (1 << n); s++) {
        int low = __builtin_ctz(s);
        sum[s] = sum[s & (s - 1)] + w[low];
        if ((s & (s - 1)) == 0) {
            best[s] = 0;
            continue;
        }
        // A contains the lowest symbol, so each split is counted once
        for (int a = (s - 1) & s; a > 0; a = (a - 1) & s)
            if (a >> low & 1) best[s] = min(best[s], best[a] + best[s ^ a]);
        best[s] += sum[s];
    }
    return best[(1 << n) - 1];
}

void check_codes(const vector<long long>& w, const HuffmanResult& r) {
    int n = w.size();
    assert((int)r.codes.size() == n);
    long long weighted = 0;
    for (int i = 0; i < n; i++) {
        for (char c : r.codes[i]) assert(c == '0' || c == '1');
        weighted += w[i] * (long long)r.codes[i].size();
    }
    assert(weighted == r.cost);  // the merge sum equals the weighted code length
    vector<string> s = r.codes;
    sort(s.begin(), s.end());
    for (int i = 0; i + 1 < n; i++) assert(s[i + 1].compare(0, s[i].size(), s[i]) != 0);  // prefix-free
}

int main() {
    // the page's worked example
    vector<long long> ex = {45, 13, 12, 16, 9, 5};
    HuffmanResult r = build_huffman_codes(ex);
    assert(huffman_cost(ex) == 224 && r.cost == 224 && brute_cost(ex) == 224);
    assert((r.codes == vector<string>{"0", "101", "100", "111", "1101", "1100"}));
    check_codes(ex, r);

    // one symbol: cost 0, empty codeword; two symbols: "0" and "1"
    assert(huffman_cost({7}) == 0 && build_huffman_codes({7}).codes[0].empty());
    assert((build_huffman_codes({3, 3}).codes == vector<string>{"0", "1"}));

    // ties: 1 1 2 2 has cost 12 whatever the tie rule. This rule merges the new 2 (smallest symbol 0)
    // before the leaf 2, so the lengths are 3 3 2 1; preferring the leaves gives 2 2 2 2, also cost 12.
    HuffmanResult t = build_huffman_codes({1, 1, 2, 2});
    assert(t.cost == 12 && brute_cost({1, 1, 2, 2}) == 12);
    assert(t.codes[0].size() == 3 && t.codes[1].size() == 3 && t.codes[2].size() == 2 && t.codes[3].size() == 1);
    assert(1 * 2 + 1 * 2 + 2 * 2 + 2 * 2 == 12);

    // the chain trap: four equal weights, Huffman 8, a left-to-right chain 9
    assert(huffman_cost({1, 1, 1, 1}) == 8);

    // a total far beyond 2^31: 2^17 equal weights 1e9 -> every leaf at depth 17
    vector<long long> big(1 << 17, 1000000000LL);
    assert(huffman_cost(big) == 1000000000LL * 17 * (1 << 17));

    mt19937_64 rng(12345);
    for (int it = 0; it < 3000; it++) {
        int n = 1 + rng() % 9;
        long long hi = (it % 3 == 0) ? 3 : (it % 3 == 1 ? 20 : 1000000000);
        vector<long long> w(n);
        for (auto& x : w) x = 1 + (long long)(rng() % hi);
        long long want = brute_cost(w);
        assert(huffman_cost(w) == want);
        HuffmanResult res = build_huffman_codes(w);
        assert(res.cost == want);
        if (n > 1) check_codes(w, res);
    }
    cout << "huffman-coding: all tests passed\n";
    return 0;
}
