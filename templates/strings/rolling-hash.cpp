// Template: rolling hash modulo 2^64 (unsigned overflow, fixed base) - the fast, ATTACKABLE variant
// Signal: same-length substring fingerprints, borders, or LCP via binary search, on tests nobody can
//         prepare against you (no hacks); otherwise use string-hash-61.cpp (mod 2^61 - 1, random base).
// Assumes: 0-based std::string, half-open substrings s[l, r); compare hashes of equal-length pieces only;
//          equal hashes are fingerprints, not proof of equality.
// Exposes: RollingHash(s); get(l, r) = hash of s[l, r).
// Complexity: O(n) build, O(1) get; memory 16 bytes per character (pref + power).
// Main trap: trusting it on adversarial tests: the Thue-Morse word of length 1024 and its complement
//            collide for EVERY odd base, and with an even base B^64 = 0 (rolling-hash.test.cpp checks both).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/hashing/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/hashing/findingborders/

#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct RollingHash {
    static const unsigned long long BASE = 911382323ULL;
    vector<unsigned long long> pref, power;

    explicit RollingHash(const string &s) {
        int n = static_cast<int>(s.size());
        pref.assign(n + 1, 0);
        power.assign(n + 1, 1);
        for (int i = 0; i < n; ++i) {
            pref[i + 1] = pref[i] * BASE + static_cast<unsigned long long>(s[i] + 1);
            power[i + 1] = power[i] * BASE;
        }
    }

    unsigned long long get(int l, int r) const {
        return pref[r] - pref[l] * power[r - l];
    }
};

int main() {
    string s = "abracadabra";
    RollingHash rh(s);
    cout << (rh.get(0, 4) == rh.get(7, 11)) << '\n';
    return 0;
}
