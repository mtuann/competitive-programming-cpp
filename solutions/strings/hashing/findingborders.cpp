// Problem: Finding Borders
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1732
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/hashing/findingborders/
// Method: len is a border iff hash(s[0, len)) == hash(s[n - len, n)); StringHash of
// templates/strings/string-hash-61.cpp (mod 2^61 - 1, random base). O(n) time, 17 bytes per character.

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
    vector<uint64_t> pref, power;

    static uint64_t mul(uint64_t a, uint64_t b) {
        __uint128_t c = (__uint128_t)a * b;
        uint64_t x = (uint64_t)(c & MOD) + (uint64_t)(c >> 61);
        return x >= MOD ? x - MOD : x;
    }

    explicit StringHash(const string &s) : pref(s.size() + 1, 0), power(s.size() + 1, 1) {
        for (size_t i = 0; i < s.size(); ++i) {
            pref[i + 1] = mul(pref[i], BASE) + (unsigned char)s[i] + 1;
            if (pref[i + 1] >= MOD) pref[i + 1] -= MOD;
            power[i + 1] = mul(power[i], BASE);
        }
    }

    uint64_t get(int l, int r) const {
        uint64_t sub = mul(pref[l], power[r - l]);
        return pref[r] >= sub ? pref[r] - sub : pref[r] + MOD - sub;
    }
};

const uint64_t StringHash::BASE =
    mt19937_64(chrono::steady_clock::now().time_since_epoch().count())() % (StringHash::MOD - 256) + 256;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    cin >> s;
    int n = (int)s.size();
    StringHash h(s);

    for (int len = 1; len < n; ++len)
        if (h.get(0, len) == h.get(n - len, n)) cout << len << ' ';
    cout << '\n';
    return 0;
}
