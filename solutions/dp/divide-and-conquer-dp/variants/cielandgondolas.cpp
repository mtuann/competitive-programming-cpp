// Problem: Ciel and Gondolas
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/321/E
// Topic: Lagrangian relaxation (Aliens trick), 1D/1D DP with monotone decisions, 2D prefix sums
// Statement: 1 <= n <= 4000, 1 <= k <= min(n, 800), u symmetric, u_ii = 0, 0 <= u_ij <= 9; 4 s, 512 MB.
// Idea: g(k) = best total with exactly k gondolas is convex in k (the cost has the quadrangle
// inequality), so charge a penalty lam per gondola and drop the limit on their number:
//   f(i) = min_{j < i} f(j) + cost(j + 1, i) + lam,   f(0) = 0,
// keeping, among optimal splits, the one with the fewest gondolas cnt(i). The quadrangle inequality
// makes the best j monotone in i, so one pass is O(n log n) with a deque of (candidate, first i where
// it is best) and a binary search for the point where a new candidate takes over.
// Binary search the smallest integer lam >= 0 with cnt(n) <= k; then the answer is f(n) - lam * k.
// Total O(n^2 + n log n log C), C = cost(1, n) <= 9 * 4000 * 3999 / 2 < 7.2e7.

#include <cstdio>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int read_int() {
    static char buf[1 << 16];
    static size_t len = 0, pos = 0;
    auto next = [&]() -> int {
        if (pos == len) {
            len = fread(buf, 1, sizeof buf, stdin);
            pos = 0;
            if (len == 0) return -1;
        }
        return buf[pos++];
    };
    int c = next();
    while (c != -1 && (c < '0' || c > '9')) c = next();
    int x = 0;
    while (c >= '0' && c <= '9') {
        x = x * 10 + (c - '0');
        c = next();
    }
    return x;
}

int n, w;
vector<int> pref;  // pref[i * w + j] = sum of u[a][b] for a <= i, b <= j (1-based)

long long cost(int l, int r) {  // sum of u over pairs inside l..r
    auto at = [&](int i, int j) -> long long { return pref[(size_t)i * w + j]; };
    return (at(r, r) - at(l - 1, r) - at(r, l - 1) + at(l - 1, l - 1)) / 2;
}

vector<long long> f;
vector<int> cnt;

// (value, gondolas) of the split "last gondola is j+1..i"; compared lexicographically.
pair<long long, int> cand(int j, int i, long long lam) { return {f[j] + cost(j + 1, i) + lam, cnt[j] + 1}; }

// One penalized pass; returns (f(n), cnt(n)).
pair<long long, int> solve(long long lam) {
    f.assign(n + 1, 0);
    cnt.assign(n + 1, 0);
    vector<int> qj(n + 1), qs(n + 1);  // deque: candidate qj[t] is best from position qs[t] on
    int head = 0, tail = 0;
    qj[tail] = 0, qs[tail] = 1, ++tail;
    for (int i = 1; i <= n; ++i) {
        while (head + 1 < tail && qs[head + 1] <= i) ++head;
        int j = qj[head];
        auto best = cand(j, i, lam);
        f[i] = best.first, cnt[i] = best.second;
        if (i == n) break;  // no position after n to serve
        // insert candidate i: it takes over from the first position where it is strictly better
        while (head < tail) {
            int s = max(qs[tail - 1], i + 1);
            if (cand(i, s, lam) < cand(qj[tail - 1], s, lam)) --tail;  // better from s on: drop the old one
            else break;
        }
        if (head == tail) {
            qj[tail] = i, qs[tail] = i + 1, ++tail;
            continue;
        }
        int lo = max(qs[tail - 1], i + 1), hi = n + 1;  // first position in (lo, n] where i wins, or n + 1
        while (lo + 1 < hi) {
            int mid = (lo + hi) / 2;
            if (cand(i, mid, lam) < cand(qj[tail - 1], mid, lam)) hi = mid;
            else lo = mid;
        }
        if (hi <= n) qj[tail] = i, qs[tail] = hi, ++tail;
    }
    return {f[n], cnt[n]};
}

int main() {
    n = read_int();
    int k = read_int();
    w = n + 1;
    pref.assign((size_t)w * w, 0);
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j)
            pref[(size_t)i * w + j] = read_int() + pref[(size_t)(i - 1) * w + j] + pref[(size_t)i * w + j - 1] -
                                      pref[(size_t)(i - 1) * w + j - 1];

    long long lo = 0, hi = cost(1, n) + 1;  // with lam = cost(1, n) + 1 one gondola is optimal
    while (lo < hi) {                        // smallest lam with cnt(n) <= k
        long long mid = (lo + hi) / 2;
        if (solve(mid).second <= k) hi = mid;
        else lo = mid + 1;
    }
    cout << solve(lo).first - lo * k << '\n';
    return 0;
}
