// Template: hash map with separate chaining (the layout std::unordered_map uses inside)
// Use when you want to see, test or tune what unordered_map does: buckets, chains, load factor, rehash.
// In a contest prefer unordered_map with SplitMixHash (templates/foundations/splitmix-hash.cpp).
// Assumes: 64-bit integer keys; m buckets numbered 0..m-1, bucket(key) = h(key) mod m (a remainder, so 0-based);
//          h = splitmix64 with a fixed seed, or the identity (what libstdc++'s std::hash<long long> does) when
//          the second constructor argument is false.
// Exposes: ChainedHashMap(m, mix): find(key) -> pointer to the value or nullptr, assign(key, value),
//          erase(key) -> bool, rehash(m), size(), bucket_count(), bucket(key).
// Complexity: expected O(1 + load) per operation with a good hash, load = size / m <= max_load = 1;
//             O(size) per operation when all keys share one bucket. Memory: m bucket headers + one entry per key.
// Main trap: with the identity hash, keys that are multiples of m all land in bucket 0.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/hash-tables-universal-perfect/

#include <cstdint>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct ChainedHashMap {
    vector<vector<pair<long long, long long>>> b;  // b[i] = chain of bucket i: (key, value) pairs
    size_t n = 0;                                    // number of keys
    double max_load = 1.0;                           // rehash when n / m would exceed this
    bool mix;                                        // true: splitmix64, false: identity

    explicit ChainedHashMap(size_t m = 7, bool mix = true) : b(m), mix(mix) {}

    static uint64_t splitmix64(uint64_t x) {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t bucket(long long key) const {
        uint64_t h = mix ? splitmix64((uint64_t)key) : (uint64_t)key;
        return h % b.size();
    }
    size_t size() const { return n; }
    size_t bucket_count() const { return b.size(); }

    long long *find(long long key) {
        for (auto &kv : b[bucket(key)])
            if (kv.first == key) return &kv.second;
        return nullptr;
    }

    void assign(long long key, long long value) {
        if (long long *p = find(key)) {
            *p = value;
            return;
        }
        if (n + 1 > max_load * b.size()) rehash(2 * b.size() + 1);
        b[bucket(key)].push_back({key, value});
        ++n;
    }

    bool erase(long long key) {
        auto &chain = b[bucket(key)];
        for (size_t i = 0; i < chain.size(); ++i)
            if (chain[i].first == key) {
                chain[i] = chain.back();  // order inside a chain does not matter
                chain.pop_back();
                --n;
                return true;
            }
        return false;
    }

    void rehash(size_t m) {
        vector<vector<pair<long long, long long>>> old(m);
        swap(old, b);  // b now has m empty buckets
        for (auto &chain : old)
            for (auto &kv : chain) b[bucket(kv.first)].push_back(kv);
    }
};

int main() {
    // Demo: the identity hash with 5 buckets; 12, 7, 22, 17 all leave remainder 2.
    ChainedHashMap h(5, false);
    for (long long k : {12, 7, 22, 3, 17}) h.assign(k, k * 10);
    cout << h.bucket_count() << ' ' << h.b[2].size() << ' ' << *h.find(22) << '\n';  // 5 4 220
    h.assign(8, 80);  // the 6th key: 6 > 1.0 * 5, rehash to 11 buckets first
    cout << h.bucket_count() << ' ' << (h.find(9) == nullptr) << '\n';  // 11 1
    return 0;
}
