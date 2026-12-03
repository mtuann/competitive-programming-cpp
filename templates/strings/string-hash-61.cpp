// Template: polynomial string hash modulo the prime 2^61 - 1 with a random base
// Signal: many equal-length substring comparisons, borders over many lengths, LCP or order of two
//         substrings by binary search.
// Assumes: 0-based std::string, half-open substrings s[l, r); compare hashes of equal-length pieces only.
//          The base is drawn at random when the program starts, so for two different strings of length
//          len, P(equal hashes) <= (len - 1) / (2^61 - 1) whatever the test is.
// Exposes: StringHash(s); get(l, r) = hash of s[l, r); lcp(a, b) = longest common prefix of s[a, n) and
//          s[b, n); less_than(l1, r1, l2, r2) = is s[l1, r1) < s[l2, r2) lexicographically.
// Complexity: O(n) build, O(1) get, O(log n) lcp and less_than; memory 17 bytes per character
//             (pref + power + a copy of s).
// Main trap: a fixed base with arithmetic mod 2^64 (Thue-Morse strings break every such base, see the
//            topic page), or comparing hashes of pieces of different lengths.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/hashing/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/hashing/findingborders/

#include <algorithm>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

struct StringHash {
    static constexpr uint64_t MOD = (1ULL << 61) - 1;
    static const uint64_t BASE;
    string s;
    vector<uint64_t> pref, power;

    static uint64_t mul(uint64_t a, uint64_t b) {  // a * b mod 2^61 - 1, for a, b < MOD
        __uint128_t c = (__uint128_t)a * b;
        uint64_t x = (uint64_t)(c & MOD) + (uint64_t)(c >> 61);  // 2^61 = 1 (mod 2^61 - 1)
        return x >= MOD ? x - MOD : x;
    }

    explicit StringHash(const string &str) : s(str), pref(str.size() + 1, 0), power(str.size() + 1, 1) {
        for (size_t i = 0; i < s.size(); ++i) {
            pref[i + 1] = mul(pref[i], BASE) + (unsigned char)s[i] + 1;
            if (pref[i + 1] >= MOD) pref[i + 1] -= MOD;
            power[i + 1] = mul(power[i], BASE);
        }
    }

    uint64_t get(int l, int r) const {  // hash of s[l, r)
        uint64_t sub = mul(pref[l], power[r - l]);
        return pref[r] >= sub ? pref[r] - sub : pref[r] + MOD - sub;
    }

    int lcp(int a, int b) const {  // last_false: length lo matches, length hi does not (or is too long)
        int lo = 0, hi = (int)s.size() - max(a, b) + 1;
        while (hi - lo > 1) {
            int mid = lo + (hi - lo) / 2;
            if (get(a, a + mid) == get(b, b + mid)) lo = mid;
            else hi = mid;
        }
        return lo;
    }

    bool less_than(int l1, int r1, int l2, int r2) const {  // s[l1, r1) < s[l2, r2)
        int len = min(r1 - l1, r2 - l2);
        int k = min(lcp(l1, l2), len);
        if (k == len) return r1 - l1 < r2 - l2;
        return s[l1 + k] < s[l2 + k];
    }
};

const uint64_t StringHash::BASE =
    mt19937_64(chrono::steady_clock::now().time_since_epoch().count())() % (StringHash::MOD - 256) + 256;

int main() {
    StringHash h("abracadabra");
    cout << (h.get(0, 4) == h.get(7, 11)) << ' ' << h.lcp(0, 7) << ' ' << h.less_than(0, 4, 1, 3) << '\n';
    return 0;
}
