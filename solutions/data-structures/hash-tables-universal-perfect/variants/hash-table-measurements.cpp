// Measurements quoted on the Hash Tables topic page (not a solution; variants/ is not part of the solution set).
// Build with GCC (libstdc++ and PBDS):  g++-16 -std=c++17 -O2 hash-table-measurements.cpp -o measure && ./measure
// Prints: (1) bucket_count() of unordered_map<long long, int> as it grows from empty, and after reserve(200001);
//         (2) seconds to insert 1e6 and 2e6 random keys with and without reserve, and with gp_hash_table;
//         (3) the anti-hash loop of Subarray Sums II (prefix sums k * P) with the default hash and with splitmix64;
//         (4) requested heap bytes per element (global operator new counts every allocation).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/hash-tables-universal-perfect/
#include <chrono>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <ext/pb_ds/assoc_container.hpp>
#include <map>
#include <new>
#include <random>
#include <unordered_map>
#include <vector>

using namespace std;

static long long live = 0, peak = 0;
void *operator new(size_t n) {
    size_t *p = (size_t *)malloc(n + 16);
    if (!p) throw bad_alloc();
    *p = n;
    live += n;
    if (live > peak) peak = live;
    return (char *)p + 16;
}
void operator delete(void *q) noexcept {
    if (!q) return;
    size_t *p = (size_t *)((char *)q - 16);
    live -= *p;
    free(p);
}
void operator delete(void *q, size_t) noexcept { operator delete(q); }

struct SplitMixHash {
    static uint64_t splitmix64(uint64_t x) {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t operator()(uint64_t x) const {
        static const uint64_t SEED = chrono::steady_clock::now().time_since_epoch().count();
        return splitmix64(x + SEED);
    }
};

double now() { return chrono::duration<double>(chrono::steady_clock::now().time_since_epoch()).count(); }

template <class M> double attack(long long P, int n, bool reserve) {
    double t = now();
    M m;
    if (reserve) m.reserve(n + 1);
    long long s = 0, ans = 0;
    m[0] = 1;
    for (int i = 0; i < n; ++i) {
        s += P;  // prefix sums 0, P, 2P, ...; x = -P so every lookup misses
        auto it = m.find(s + P);
        if (it != m.end()) ans += it->second;
        ++m[s];
    }
    if (ans) printf("unexpected\n");
    return now() - t;
}

int main() {
    {
        unordered_map<long long, int> m;
        size_t last = m.bucket_count();
        for (int i = 1; i <= 200000; ++i) {
            m[i] = 1;
            if (m.bucket_count() != last) printf("insert %d: bucket_count %zu\n", i, last = m.bucket_count());
        }
        unordered_map<long long, int> r;
        r.reserve(200001);
        printf("reserve(200001): bucket_count %zu\n", r.bucket_count());
    }
    mt19937_64 rng(1);
    for (int n : {1000000, 2000000}) {
        vector<long long> keys(n);
        for (auto &k : keys) k = rng() % (uint64_t)1e18;
        for (int reserve = 0; reserve < 2; ++reserve) {
            double t = now();
            {
                unordered_map<long long, int, SplitMixHash> m;
                if (reserve) m.reserve(n);
                for (auto k : keys) ++m[k];
            }
            printf("n = %d, reserve %d: unordered_map %.3f s\n", n, reserve, now() - t);
        }
        double t = now();
        {
            __gnu_pbds::gp_hash_table<long long, int, SplitMixHash> m;
            for (auto k : keys) ++m[k];
        }
        printf("n = %d: gp_hash_table %.3f s\n", n, now() - t);
    }
    for (long long P : {172933LL, 202409LL})
        printf("attack P = %lld: default %.2f s, default + reserve %.2f s, splitmix %.3f s\n", P,
               attack<unordered_map<long long, int>>(P, 200000, false), attack<unordered_map<long long, int>>(P, 200000, true),
               attack<unordered_map<long long, int, SplitMixHash>>(P, 200000, true));
    {
        const int n = 200000;
        vector<long long> keys(n);
        for (auto &k : keys) k = rng();
        long long base = live;
        {
            unordered_map<long long, int, SplitMixHash> m;
            for (auto k : keys) m[k];
            printf("unordered_map: %.1f B/elem (bucket_count %zu)\n", double(live - base) / n, m.bucket_count());
        }
        {
            unordered_map<long long, int, SplitMixHash> m;
            m.reserve(n);
            for (auto k : keys) m[k];
            printf("unordered_map + reserve: %.1f B/elem\n", double(live - base) / n);
        }
        peak = live;
        {
            __gnu_pbds::gp_hash_table<long long, int, SplitMixHash> m;
            for (auto k : keys) m[k];
            printf("gp_hash_table: %.1f B/elem, peak %.1f\n", double(live - base) / n, double(peak - base) / n);
        }
        {
            map<long long, int> m;
            for (auto k : keys) m[k];
            printf("map: %.1f B/elem\n", double(live - base) / n);
        }
        {
            vector<pair<long long, int>> v;
            v.reserve(n);
            for (auto k : keys) v.push_back({k, 0});
            printf("sorted vector<pair<long long, int>>: %.1f B/elem\n", double(live - base) / n);
        }
    }
    return 0;
}
