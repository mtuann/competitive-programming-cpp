// Problem: Destiny
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/840/D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/streaming-sketches/destiny/
// Limits: 1 <= n, q <= 3*10^5, 1 <= a_i <= n, 1 <= l <= r <= n, 2 <= k <= 5; time 2.5 s, memory 512 MB.
// Idea (randomized sampling, Monte Carlo): a value with more than len / k occurrences in a[l..r] is hit by a
// uniform random position with probability above 1 / k. Draw T = 30 k positions; a qualifying value appears in the
// sample about T / k = 30 times, and fewer than 3 times with probability below 3e-12 (binomial tail, about 2.1e-12 at
// k = 5, the worst case). So only sampled values seen at least 3 times are counted exactly (sorted position lists, binary
// search), and the smallest one with f * k > len is printed. A wrong answer needs a missed value; "-1" or a too
// large value is the only possible error, with probability at most about 2e-12 per query.
// O(q k log n) time, O(n) memory. Fixed seed for reproducible tests. A counter per value replaces sorting the sample:
// with up to 150 draws per query the sort alone is too slow for the limit.

#include <algorithm>
#include <cstdio>
#include <random>
#include <vector>

using namespace std;

static char buf[1 << 16];
static int blen = 0, bpos = 0;
static inline int readInt() {
    int c = 0, x = 0;
    for (;;) {
        if (bpos == blen) { blen = (int)fread(buf, 1, sizeof buf, stdin), bpos = 0; if (blen <= 0) return 0; }
        c = buf[bpos++];
        if (c >= 0x30 && c <= 0x39) break;
    }
    for (;;) {
        x = x * 10 + (c - 0x30);
        if (bpos == blen) { blen = (int)fread(buf, 1, sizeof buf, stdin), bpos = 0; if (blen <= 0) break; }
        c = buf[bpos++];
        if (c < 0x30 || c > 0x39) break;
    }
    return x;
}

int main() {
    int n = readInt(), q = readInt();
    vector<int> a(n + 1);
    vector<vector<int>> pos(n + 1);
    for (int i = 1; i <= n; ++i) a[i] = readInt(), pos[a[i]].push_back(i);
    mt19937 rng(840);
    vector<int> sample, seen(n + 1, 0);  // seen[v] = occurrences of v in the current sample
    vector<char> out;
    out.reserve((size_t)q * 8);
    char tmp[16];
    while (q--) {
        int l = readInt(), r = readInt(), k = readInt();
        long long len = r - l + 1;
        int T = 30 * k;
        sample.resize(T);
        for (int t = 0; t < T; ++t) {
            int v = a[l + (int)(((unsigned long long)rng() * (unsigned long long)len) >> 32)];
            sample[t] = v, ++seen[v];
        }
        int ans = -1;
        for (int v : sample) {
            int c = seen[v];
            seen[v] = 0;  // clears the counter: each distinct value is looked at once
            if (c < 3 || (ans != -1 && v > ans)) continue;
            const vector<int>& p = pos[v];
            long long f = upper_bound(p.begin(), p.end(), r) - lower_bound(p.begin(), p.end(), l);
            if (f * k > len) ans = v;
        }
        int w = snprintf(tmp, sizeof tmp, "%d\n", ans);
        out.insert(out.end(), tmp, tmp + w);
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
