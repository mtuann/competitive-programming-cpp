// Template: one-pass summaries of a stream: Boyer-Moore majority vote, Misra-Gries heavy hitters (mergeable),
//           Count-Min sketch, reservoir sampling and a Bloom filter.
// Signal: the input is too big to store (a memory limit of a few MB, "one pass"), or a range / segment-tree
//         query needs a small summary that can be merged: "occurs more than half / more than len/k times",
//         "approximate counts", "a uniform sample", "have I seen this before?".
// Assumes: items are long long; weights and counts fit in long long; 0-based everything. Count-Min and Bloom
//          hash with h(x) = ((a x + b) mod p) mod w, p = 2^61 - 1, a in [1, p), b in [0, p) drawn from the given
//          generator (a universal family: two different keys in [0, p) collide with probability at most 1/w;
//          items are reduced to (uint64_t)x mod p first, so keep them in [0, 2^61 - 1) for the guarantee).
// Exposes: MajorityVote{cand, cnt}.add(x) / .merge(o);  MisraGries(K).add(x, w) / .merge(o) / .estimate(x) /
//          .counters;  CountMin(width, depth, rng).add(x, c) / .estimate(x);  Reservoir<T>(k, rng).add(x) /
//          .sample;  Bloom(bits, hashes, rng).add(x) / .maybe_contains(x).
// Guarantees (proved on the page unless marked cited), n = total weight seen so far:
//   MajorityVote: if some item occurs more than n/2 times, it is cand (merging keeps this).
//   MisraGries with K counters: f(x) - n/(K+1) <= estimate(x) <= f(x), also after merges; so every item with
//            f(x) > n/(K+1) is in counters.
//   CountMin (nonnegative counts): estimate(x) >= f(x) always; estimate(x) <= f(x) + n e / width with
//            probability at least 1 - e^(-depth) (Cormode and Muthukrishnan 2005).
//   Reservoir: after n >= k items, every k-subset of the items is the sample with probability 1 / C(n, k).
//   Bloom: no false negatives; false-positive rate about (1 - e^(-hashes n / bits))^hashes (heuristic, cited).
// Complexity: MajorityVote O(1) per item; MisraGries O(K) per item, O(K log K) per merge; CountMin O(depth) per
//             item; Reservoir O(1); Bloom O(hashes). Memory O(1), O(K), O(width depth), O(k), bits / 8 bytes.
// Main trap: Boyer-Moore and Misra-Gries give CANDIDATES: if the majority is not guaranteed, count the candidate
//            again (second pass, or positions + binary search). Count-Min only over-estimates, and only with
//            nonnegative updates.
// Demo input: n K, then n items. Demo output: the majority candidate, then the Misra-Gries counters "value:count".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/streaming-sketches/

#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <random>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

struct MajorityVote {
    ll cand = 0, cnt = 0;
    void add(ll x) {
        if (cnt == 0) cand = x, cnt = 1;
        else if (cand == x) ++cnt;
        else --cnt;
    }
    // The summary of a concatenation: pair off distinct candidates.
    void merge(const MajorityVote& o) {
        if (o.cnt == 0) return;
        if (cnt == 0 || cand == o.cand) cand = o.cand, cnt += o.cnt;
        else if (cnt >= o.cnt) cnt -= o.cnt;
        else cand = o.cand, cnt = o.cnt - cnt;
    }
};

struct MisraGries {
    int K;
    vector<pair<ll, ll>> counters;  // (value, count), at most K entries, every count > 0
    explicit MisraGries(int k) : K(k) {}
    void add(ll x, ll w = 1) {
        for (auto& [v, c] : counters)
            if (v == x) {
                c += w;
                return;
            }
        counters.push_back({x, w});
        if ((int)counters.size() > K) reduce();
    }
    void merge(const MisraGries& o) {
        for (auto [v, c] : o.counters) {
            bool found = false;
            for (auto& [u, d] : counters)
                if (u == v) d += c, found = true;
            if (!found) counters.push_back({v, c});
        }
        if ((int)counters.size() > K) reduce();
    }
    ll estimate(ll x) const {
        for (auto [v, c] : counters)
            if (v == x) return c;
        return 0;
    }

  private:
    // Subtract the (K+1)-th largest count from every counter and drop the ones that reach 0.
    void reduce() {
        sort(counters.begin(), counters.end(), [](auto& a, auto& b) { return a.second > b.second; });
        ll cut = counters[K].second;
        vector<pair<ll, ll>> kept;
        for (auto [v, c] : counters)
            if (c > cut) kept.push_back({v, c - cut});
        counters = kept;
    }
};

struct UniversalHash {  // h(x) = ((a x + b) mod p) mod w, p = 2^61 - 1
    static constexpr uint64_t P = (1ULL << 61) - 1;
    uint64_t a, b, w;
    UniversalHash(uint64_t width, mt19937_64& rng) : w(width) {
        a = 1 + rng() % (P - 1);
        b = rng() % P;
    }
    uint64_t operator()(ll x) const {
        uint64_t key = (uint64_t)x % P;
        __uint128_t t = (__uint128_t)a * key + b;
        uint64_t r = (uint64_t)(t & P) + (uint64_t)(t >> 61);  // t mod p, using 2^61 = 1 (mod p)
        r = (r & P) + (r >> 61);
        if (r >= P) r -= P;
        return r % w;
    }
};

struct CountMin {
    int width, depth;
    vector<UniversalHash> h;
    vector<vector<ll>> table;
    CountMin(int width_, int depth_, mt19937_64& rng) : width(width_), depth(depth_), table(depth_, vector<ll>(width_, 0)) {
        for (int r = 0; r < depth; ++r) h.emplace_back(width, rng);
    }
    void add(ll x, ll c = 1) {
        for (int r = 0; r < depth; ++r) table[r][h[r](x)] += c;
    }
    ll estimate(ll x) const {
        ll best = table[0][h[0](x)];
        for (int r = 1; r < depth; ++r) best = min(best, table[r][h[r](x)]);
        return best;
    }
};

// Algorithm R: keep the first k items; item number i (1-based, i > k) replaces a random slot with probability k/i.
template <class T> struct Reservoir {
    int k;
    ll seen = 0;
    vector<T> sample;
    mt19937_64& rng;
    Reservoir(int k_, mt19937_64& r) : k(k_), rng(r) {}
    void add(const T& x) {
        ++seen;
        if ((ll)sample.size() < k) {
            sample.push_back(x);
            return;
        }
        ll j = (ll)(rng() % (uint64_t)seen);  // uniform in [0, seen)
        if (j < k) sample[j] = x;
    }
};

struct Bloom {
    vector<uint64_t> bits;
    vector<UniversalHash> h;
    Bloom(uint64_t m, int hashes, mt19937_64& rng) : bits((m + 63) / 64, 0) {
        for (int i = 0; i < hashes; ++i) h.emplace_back(m, rng);
    }
    void add(ll x) {
        for (auto& f : h) {
            uint64_t p = f(x);
            bits[p >> 6] |= 1ULL << (p & 63);
        }
    }
    bool maybe_contains(ll x) const {
        for (auto& f : h) {
            uint64_t p = f(x);
            if (!(bits[p >> 6] >> (p & 63) & 1)) return false;
        }
        return true;
    }
};

int main() {
    int n, K;
    if (scanf("%d %d", &n, &K) != 2 || K < 1) return 0;
    MajorityVote mv;
    MisraGries mg(K);
    for (int i = 0; i < n; ++i) {
        ll x;
        scanf("%lld", &x);
        mv.add(x);
        mg.add(x);
    }
    printf("%lld\n", mv.cand);
    for (auto [v, c] : mg.counters) printf("%lld:%lld ", v, c);
    printf("\n");
    return 0;
}
