// Template: splitmix64 hash for unordered_map / unordered_set (anti-hash safe)
// Use when you want average O(1) lookups by integer key and the tests may be adversarial
// (Codeforces hacks): the default std::hash<long long> is the identity, so an attacker can pick
// keys that all fall into one bucket and every operation becomes O(n).
// Signal: "count by key" or "is x present?" with keys up to 1e18, n up to 1e6, and map is too slow.
// Assumes: integer keys (anything convertible to uint64_t). For pairs, combine two keys first.
// Exposes: struct SplitMixHash; use as unordered_map<long long, int, SplitMixHash>.
// Complexity: O(1) per hash; average O(1) per lookup. The seed comes from the clock at start-up,
//             so a test prepared before the run cannot target it.
// Main trap: forgetting the third template argument (the hash is then the default one again);
//            reserve() before n inserts avoids repeated rehashing.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/stl/
//   Background: https://codeforces.com/blog/entry/62393

#include <chrono>
#include <cstdint>
#include <iostream>
#include <unordered_map>

using namespace std;

struct SplitMixHash {
    // splitmix64 finalizer (S. Vigna's C version, constants from D. Stafford's Mix13): every input bit
    // changes about half of the output bits.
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

int main() {
    // Demo: count how often each value occurs.
    unordered_map<long long, int, SplitMixHash> freq;
    freq.reserve(1 << 10);
    for (long long x : {5LL, 1000000000000LL, 5LL, -3LL}) ++freq[x];
    cout << freq.size() << ' ' << freq[5] << '\n';  // 3 2
    return 0;
}
