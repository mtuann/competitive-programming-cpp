// Stress test for streaming-sketches.cpp.
//  1. MajorityVote on random streams (small alphabets, planted majorities, ties at exactly n/2): if some value
//     occurs more than n/2 times it is cand; merging the summaries of random splits gives the same guarantee.
//  2. MisraGries with K = 1..5 counters: f(x) - n/(K+1) <= estimate(x) <= f(x) for every value, for the plain
//     stream and for summaries merged in random tree shapes (segment-tree style).
//  3. CountMin, width = ceil(e / eps), depth = ceil(ln(1 / delta)): estimate >= f always; over 400 independent
//     sketches the fraction of (sketch, query) pairs with estimate > f + eps n stays below delta.
//  4. Reservoir, k = 3 of n = 7: over 350000 runs every one of the C(7, 3) = 35 subsets appears with frequency
//     within 5% of 1/35; k >= n keeps everything.
//  5. Bloom: no false negatives; the false-positive rate on 2e5 fresh queries is within 20% of
//     (1 - e^(-h n / m))^h for (m, h, n) = (8 n, 5, 20000) and (10 n, 7, 20000).
#define main template_demo_main
#include "streaming-sketches.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <map>
#include <set>

mt19937_64 trng(20261203);
ll irand(ll lo, ll hi) { return lo + (ll)(trng() % (uint64_t)(hi - lo + 1)); }

vector<ll> random_stream(int n) {
    int alpha = irand(1, 6);
    vector<ll> s(n);
    ll planted = irand(1, alpha);
    int share = irand(0, 100);
    for (ll& x : s) x = irand(0, 99) < share ? planted : irand(1, alpha);
    shuffle(s.begin(), s.end(), trng);
    return s;
}

// summaries of s[l..r) merged as a random binary tree
template <class S, class Make> S merged(const vector<ll>& s, int l, int r, Make make) {
    if (r - l <= 1 || irand(0, 3) == 0) {
        S x = make();
        for (int i = l; i < r; ++i) x.add(s[i]);
        return x;
    }
    int m = irand(l + 1, r - 1);
    S a = merged<S>(s, l, m, make), b = merged<S>(s, m, r, make);
    a.merge(b);
    return a;
}

int main() {
    for (int trial = 0; trial < 20000; ++trial) {
        int n = irand(1, 40);
        auto s = random_stream(n);
        map<ll, ll> f;
        for (ll x : s) ++f[x];
        MajorityVote mv;
        for (ll x : s) mv.add(x);
        auto mv2 = merged<MajorityVote>(s, 0, n, [] { return MajorityVote(); });
        for (auto [v, c] : f)
            if (2 * c > n) assert(mv.cand == v && mv2.cand == v);
        for (int K = 1; K <= 5; ++K) {
            MisraGries mg(K);
            for (ll x : s) mg.add(x);
            auto mg2 = merged<MisraGries>(s, 0, n, [K] { return MisraGries(K); });
            for (auto* g : {&mg, &mg2}) {
                assert((int)g->counters.size() <= K);
                for (auto [v, c] : f) {
                    ll e = g->estimate(v);
                    assert(e <= c && (K + 1) * (c - e) <= n);
                }
            }
        }
    }
    {  // Count-Min
        const double eps = 0.01, delta = 0.05;
        int width = (int)ceil(exp(1.0) / eps), depth = (int)ceil(log(1 / delta));
        int bad = 0, total = 0;
        for (int sk = 0; sk < 400; ++sk) {
            mt19937_64 rng(sk);
            CountMin cm(width, depth, rng);
            map<ll, ll> f;
            ll n = 0;
            for (int i = 0; i < 3000; ++i) {
                ll x = irand(0, 2) ? irand(1, 50) : irand(1, 1000000000);  // heavy small values and a long tail
                ll c = irand(1, 3);
                cm.add(x, c), f[x] += c, n += c;
            }
            for (auto [v, c] : f) {
                ll e = cm.estimate(v);
                assert(e >= c);
                bad += e > c + eps * n;
                ++total;
            }
        }
        printf("count-min: %d of %d estimates above f + eps n (delta = %.2f)\n", bad, total, delta);
        assert(bad <= delta * total);
    }
    {  // reservoir
        map<vector<int>, int> seen;
        const int R = 350000;
        mt19937_64 rng(7);
        for (int r = 0; r < R; ++r) {
            Reservoir<int> res(3, rng);
            for (int i = 0; i < 7; ++i) res.add(i);
            vector<int> s = res.sample;
            sort(s.begin(), s.end());
            ++seen[s];
        }
        assert(seen.size() == 35);
        for (auto& [s, c] : seen) assert(fabs(c / (double)R * 35 - 1) < 0.05);
        Reservoir<int> all(10, rng);
        for (int i = 0; i < 4; ++i) all.add(i);
        assert(all.sample == vector<int>({0, 1, 2, 3}));
    }
    {  // Bloom
        for (auto [ratio, hashes] : vector<pair<int, int>>{{8, 5}, {10, 7}}) {
            const int n = 20000;
            uint64_t m = (uint64_t)ratio * n;
            mt19937_64 rng(ratio);
            Bloom bf(m, hashes, rng);
            set<ll> in;
            while ((int)in.size() < n) in.insert(irand(1, 1LL << 40));
            for (ll x : in) bf.add(x);
            for (ll x : in) assert(bf.maybe_contains(x));
            int fp = 0, q = 0;
            while (q < 200000) {
                ll x = irand(1, 1LL << 40);
                if (in.count(x)) continue;
                ++q, fp += bf.maybe_contains(x);
            }
            double rate = fp / (double)q, predicted = pow(1 - exp(-(double)hashes * n / m), hashes);
            printf("bloom m/n = %d, h = %d: false positives %.5f, formula %.5f\n", ratio, hashes, rate, predicted);
            assert(fabs(rate / predicted - 1) < 0.2);
        }
    }
    puts("streaming-sketches: all tests passed");
    return 0;
}
