// Test generator for Library Checker Range Chmin Chmax Add Range Sum (N, Q <= 2*10^5; |a_i| <= 10^12 at all
// times; queries "0 l r b" chmin, "1 l r b" chmax, "2 l r b" add, "3 l r" sum, 0 <= l < r <= N, 0-based [l, r)).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N, Q <= 10; values from {-3..3}, {-30..30} or near +-10^12 by seed (adds keep |a_i| <= 10^12)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 2*10^5; shape by seed % 4: 0 random (|a_i| <= 5*10^11, |b| of chmin/chmax <= 8*10^11,
//          adds |b| <= 10^6, so values stay within 10^12); 1 the Theta(log^2 n) construction of Library Checker
//          issue #1369 (Fibonacci "hack sequence" repeated every 2^15 positions, adds, whole-array chmax
//          cascades, one-position chmin; 2000 random sums); 2 values in {-3..3}, random operations (one / two
//          distinct values everywhere); 3 sorted distinct values, whole-array chmin and chmax closing in
// Edge cases:
//   1. the sample
//   2. N = 1: every operation type
//   3. two distinct values: chmin between them (min2 must follow), then chmax above the new maximum (it reads
//      min2), then whole-range clamps to one value
//   4. all values equal; chmin / chmax equal to the value (break); a negative add
//   5. values +-10^12 (five of them sum to 5*10^12: overflows int)
//   6. chmax above everything (the whole range becomes b), chmin below everything
//   7. ranges [0, 1), [N - 1, N) and [0, N) only
//   8. add, chmin, add on a part, chmax: pushes must apply the pending add before the caps
//   9. the mirror of 3: chmax between two values (max2 must follow), then chmin below the new minimum
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

typedef long long ll;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
const ll A = 1000000000000LL;

struct Q {
    ll ty, l, r, b;
};

void print(const vector<ll> &a, const vector<Q> &qs) {
    string out = to_string(a.size()) + " " + to_string(qs.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 < a.size() ? " " : "\n");
    for (const Q &q : qs) {
        out += to_string(q.ty) + " " + to_string(q.l) + " " + to_string(q.r);
        out += q.ty == 3 ? "\n" : " " + to_string(q.b) + "\n";
    }
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print({1, 2, 3, 4, 5}, {{3, 0, 5, 0}, {2, 2, 4, 100}, {3, 0, 3, 0}, {0, 1, 3, 10}, {3, 2, 5, 0}, {1, 2, 5, 20}, {3, 0, 5, 0}}); return true;
        case 2: print({-7}, {{0, 0, 1, 5}, {3, 0, 1, 0}, {0, 0, 1, -9}, {1, 0, 1, -8}, {2, 0, 1, 3}, {3, 0, 1, 0}}); return true;
        case 3: print({3, 7, 3, 7}, {{0, 0, 4, 5}, {3, 0, 4, 0}, {1, 0, 4, 6}, {3, 0, 4, 0}, {2, 1, 3, 2}, {3, 0, 4, 0}, {0, 0, 4, 1}, {1, 0, 4, 9}, {3, 0, 4, 0}, {3, 1, 2, 0}}); return true;
        case 4: print({6, 6, 6, 6, 6}, {{0, 0, 5, 6}, {1, 0, 5, 6}, {2, 0, 5, -10}, {3, 0, 5, 0}, {0, 1, 4, -4}, {3, 0, 5, 0}}); return true;
        case 5: print({A, A, A, A, A, -A}, {{3, 0, 5, 0}, {3, 0, 6, 0}, {0, 2, 6, -A}, {3, 0, 6, 0}, {1, 0, 3, A}, {3, 0, 6, 0}}); return true;
        case 6: print({5, -2, 9, 0, 4}, {{1, 0, 5, 100}, {3, 0, 5, 0}, {0, 0, 5, -50}, {3, 0, 5, 0}, {3, 2, 4, 0}}); return true;
        case 7: print({8, 1, 6, 3, 5}, {{0, 0, 1, 2}, {1, 4, 5, 9}, {3, 0, 5, 0}, {2, 0, 5, 1}, {0, 0, 5, 7}, {3, 0, 1, 0}, {3, 4, 5, 0}, {3, 0, 5, 0}}); return true;
        case 9: print({3, 7, 3, 7}, {{1, 0, 4, 5}, {3, 0, 4, 0}, {0, 0, 4, 4}, {3, 0, 4, 0}, {3, 2, 3, 0}}); return true;
        case 8: print({1, 9, 4, 6, 2, 8}, {{2, 0, 6, 3}, {0, 0, 6, 8}, {2, 1, 4, -5}, {1, 0, 6, 4}, {3, 0, 6, 0}, {3, 1, 3, 0}, {0, 2, 5, 3}, {3, 0, 6, 0}}); return true;
    }
    return false;
}

// Library Checker issue #1369 (data_structure/range_chmin_chmax_add_range_sum/gen/issue_1369_log2.cpp), ported.
vector<ll> fibs(ll K) {
    vector<ll> f(K * 2 + 1, 1);
    for (ll i = 2; i <= K * 2; i++) f[i] = f[i - 1] + f[i - 2];
    return f;
}
vector<ll> hack_seq(ll K, const vector<ll> &f) {
    vector<ll> a(f[K * 2]);
    a[0] = 1;
    for (ll n = 2; n <= K; n++) {
        for (ll k = f[n * 2 - 2]; k < f[n * 2 - 2] * 2; k++) a[k] = a[k - f[n * 2 - 2]] - f[n * 2 - 2];
        for (ll k = f[n * 2 - 2] * 2; k < f[n * 2]; k++) a[k] = a[k - f[n * 2 - 1]] - f[n * 2 - 1];
        for (ll k = 0; k < f[n * 2]; k++) a[k] += f[n * 2];
        a[f[n * 2 - 2] - 1] = f[n * 2 - 1];
        a[f[n * 2] - 1] = 0;
    }
    return a;
}
vector<ll> transitions(ll K, const vector<ll> &f, vector<ll> a) {
    vector<ll> res;
    for (ll k = 0; k < f[K * 2 - 1]; k++) a[k] -= f[K * 2 - 2];
    for (ll k = f[K * 2 - 1]; k < f[K * 2]; k++) a[k] += f[K * 2 - 1];
    for (ll k = 0; k < f[K * 2]; k++)
        if (a[k] <= f[K * 2 - 1]) res.push_back(a[k]);
    sort(res.begin(), res.end());
    res.erase(unique(res.begin(), res.end()), res.end());
    return res;
}
void hack(ll maxn, ll maxq, ll K, ll lg) {
    ll interval = 1LL << lg;
    vector<ll> f = fibs(K), hs = hack_seq(K, f), tr = transitions(K, f, hs);
    ll len = hs.size(), N = len, cnt = 1;
    while (N + interval < maxn) cnt += 1, N += interval;
    vector<ll> a(N, tr.back());
    for (ll u = 0; u < cnt; u++)
        for (ll v = 0; v < len; v++) a[u * interval + v] = hs[v];
    ll nsum = maxq / 100;
    vector<Q> hq;
    auto push = [&](Q q) {
        if ((ll)hq.size() < maxq - nsum) hq.push_back(q);
    };
    ll cy = 0;
    while ((ll)hq.size() < maxq - nsum) {
        if (cy < f[K * 2 - 2]) {
            push({2, 0, N, f[K * 2 - 1]});
            for (ll off = 0; off < cnt * interval; off += interval) push({2, off + cy, off + (cy + f[K * 2 - 1]) % len, -f[K * 2]});
        } else {
            push({2, 0, N, -f[K * 2 - 2]});
            for (ll off = 0; off < cnt * interval; off += interval) push({2, off + (cy + f[K * 2 - 1]) % len, off + cy, f[K * 2]});
        }
        for (ll t = 1; t < (ll)tr.size(); t++) push({1, 0, N, tr[t]});
        for (ll off = 0; off < cnt * interval; off += interval) {
            ll z = (cy + f[K * 2 - 1] - 1) % len;
            push({0, off + z, off + z + 1, 0});
        }
        cy = (cy + f[K * 2 - 1]) % len;
    }
    vector<Q> qs;
    size_t p = 0;
    for (ll i = 0; i < maxq; ++i) {
        if (p < hq.size() && rng() % 100 != 0) qs.push_back(hq[p++]);
        else if (p == hq.size() || (ll)(qs.size() - p) < nsum) {
            ll l = rnd(0, N - 1), r = rnd(l + 1, N);
            qs.push_back({3, l, r, 0});
        } else qs.push_back(hq[p++]);
    }
    print(a, qs);
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n, q;
    ll lim, add;
    if (mode == "max") {
        n = q = 200000;
        int shape = seed % 4;
        if (shape == 1) {
            hack(n, q, 7, 15);
            return 0;
        }
        lim = shape == 2 ? 3 : 500000000000LL;
        add = shape == 2 ? 1 : 1000000;
        if (shape == 3) {
            vector<ll> a(n);
            for (int i = 0; i < n; ++i) a[i] = -100000 + i;
            vector<Q> qs;
            ll lo = -100000, hi = -100000 + n - 1;
            for (int k = 0; k < q; ++k) {
                if (k % 3 == 0) qs.push_back({0, 0, n, --hi});
                else if (k % 3 == 1) qs.push_back({1, 0, n, ++lo});
                else qs.push_back({3, rnd(0, n / 2), rnd(n / 2 + 1, n), 0});
            }
            print(a, qs);
            return 0;
        }
    } else {
        n = (int)rnd(1, 10), q = (int)rnd(1, 10);
        lim = seed % 3 == 0 ? 3 : seed % 3 == 1 ? 30 : A - 100;
        add = seed % 3 == 2 ? 9 : lim;
    }
    vector<ll> a(n);
    for (auto &x : a) x = rnd(-lim, lim);
    ll capb = mode == "max" ? lim * 8 / 5 : lim;  // chmin / chmax bound (8*10^11 on max)
    if (mode != "max" && seed % 3 == 2) capb = A - 100;
    vector<Q> qs;
    for (int k = 0; k < q; ++k) {
        ll l = rnd(0, n - 1), r = rnd(l + 1, n), ty = rnd(0, 3);
        if (ty == 0 || ty == 1) qs.push_back({ty, l, r, rnd(-capb, capb)});
        else if (ty == 2) qs.push_back({2, l, r, rnd(-add, add)});
        else qs.push_back({3, l, r, 0});
    }
    print(a, qs);
    return 0;
}
