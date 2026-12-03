// Stress test: de_bruijn_cycle / de_bruijn_linear (Lyndon words, FKM) for k = 1 .. 6 and k^n <= 2 * 10^5.
// Claims checked: (1) the cycle has length k^n and starts with n zeros, the linear form has length k^n + n - 1;
// (2) every word of length n over 0..k-1 occurs exactly once in the linear form; (3) when k^n <= 4096 the linear form
// is the lexicographically smallest valid sequence (exhaustive depth-first search in symbol order with backtracking);
// (4) for k = 2 it equals build_binary_de_bruijn(n) of de-bruijn-sequence-binary.cpp.
#define main template_demo_main
#include "de-bruijn-sequence-lyndon.cpp"
#undef main
#define main template_demo_main2
#include "de-bruijn-sequence-binary.cpp"
#undef main

#include <cassert>

static long long power(int k, int n) { long long r = 1; while (n--) r *= k; return r; }

static vector<int> smallest_by_search(int k, int n) {
    int full = (int)power(k, n), top = full / k;  // windows are base-k numbers; drop the oldest symbol with % top
    vector<char> seen(full, 0);
    vector<int> s(n, 0), choice(full + 1, 0), window(full + 1, 0);
    seen[0] = 1;
    int depth = 1;
    while (depth < full) {
        int &c = choice[depth];
        if (c == k) { c = 0; --depth; seen[window[depth]] = 0; s.pop_back(); continue; }
        int w = (window[depth - 1] % top) * k + c;
        ++c;
        if (seen[w]) continue;
        seen[w] = 1, window[depth] = w, s.push_back(c - 1);
        ++depth;
    }
    return s;
}

int main() {
    for (int k = 1; k <= 6; ++k)
        for (int n = 1; power(k, n) <= 200000 && n <= 18; ++n) {
            long long full = power(k, n);
            vector<int> cyc = de_bruijn_cycle(k, n), lin = de_bruijn_linear(k, n);
            assert((long long)cyc.size() == full && (long long)lin.size() == full + n - 1);
            for (int i = 0; i < n && i < (int)cyc.size(); ++i) assert(cyc[i] == 0);
            vector<char> seen(full, 0);
            long long w = 0, top = full / k;
            for (size_t i = 0; i < lin.size(); ++i) {
                assert(0 <= lin[i] && lin[i] < k);
                w = (w % top) * k + lin[i];
                if (i + 1 >= size_t(n)) assert(!seen[w]), seen[w] = 1;
            }
            if (full <= 4096 && k >= 2) assert(lin == smallest_by_search(k, n));
            if (k == 2) {
                string b = build_binary_de_bruijn(n);
                assert(b.size() == lin.size());
                for (size_t i = 0; i < b.size(); ++i) assert(b[i] - '0' == lin[i]);
            }
        }
    cout << "de-bruijn-sequence-lyndon: OK\n";
    return 0;
}
