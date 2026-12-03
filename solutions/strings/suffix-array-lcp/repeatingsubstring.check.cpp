// Checker for CSES 2106 Repeating Substring: any longest repeating substring is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// "-1" must match "no repeat"; otherwise the answer must consist of a-z, occur at least twice in s
// (prefix function on answer + '#' + s; overlapping occurrences count), and be as long as the brute
// force's answer. For max tests (<brute-output> empty) the optimal length is computed here by an
// independent method: binary search on the length (a repeat of length L contains one of length L - 1),
// each length tested by sorting the polynomial hashes of all its substrings.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;
typedef unsigned long long ull;

int reject(const string &why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

struct Hash {  // mod 2^61 - 1
    static constexpr ull M = (1ULL << 61) - 1, B = 1000003;
    vector<ull> h, p;
    static ull mul(ull a, ull b) {
        __uint128_t c = (__uint128_t)a * b;
        ull r = (ull)(c & M) + (ull)(c >> 61);
        return r >= M ? r - M : r;
    }
    explicit Hash(const string &s) : h(s.size() + 1, 0), p(s.size() + 1, 1) {
        for (size_t i = 0; i < s.size(); ++i) {
            h[i + 1] = (mul(h[i], B) + (unsigned char)s[i]) % M;
            p[i + 1] = mul(p[i], B);
        }
    }
    ull get(int l, int r) const { return (h[r] + M - mul(h[l], p[r - l])) % M; }  // [l, r)
};

int best_length(const string &s) {
    int n = (int)s.size();
    Hash hs(s);
    auto repeats = [&](int len) {
        vector<ull> v;
        for (int l = 0; l + len <= n; ++l) v.push_back(hs.get(l, l + len));
        sort(v.begin(), v.end());
        return adjacent_find(v.begin(), v.end()) != v.end();
    };
    int lo = 0, hi = n - 1;  // largest len with a repeat (0 = none)
    while (lo < hi) {
        int mid = (lo + hi + 1) / 2;
        if (repeats(mid)) lo = mid;
        else hi = mid - 1;
    }
    return lo;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    string s, ans, ref, extra;
    in >> s;
    if (!(sol >> ans)) return reject("no answer printed");
    if (sol >> extra) return reject("extra output: " + extra.substr(0, 20));
    int want = brute >> ref ? (ref == "-1" ? 0 : (int)ref.size()) : best_length(s);
    if (ans == "-1") {
        if (want != 0) return reject("printed -1, but a repeat of length " + to_string(want) + " exists");
        return 0;
    }
    for (char c : ans)
        if (c < 'a' || c > 'z') return reject("not a lowercase word: " + ans.substr(0, 20));
    string t = ans + '#' + s;  // count occurrences with the prefix function
    vector<int> pi(t.size(), 0);
    int count = 0;
    for (size_t i = 1; i < t.size(); ++i) {
        int j = pi[i - 1];
        while (j > 0 && t[i] != t[j]) j = pi[j - 1];
        if (t[i] == t[j]) ++j;
        pi[i] = j;
        if (j == (int)ans.size()) ++count;
    }
    if (count < 2) return reject("the answer occurs " + to_string(count) + " time(s) in s, not twice");
    if ((int)ans.size() != want)
        return reject("length " + to_string(ans.size()) + ", a longest repeat has length " + to_string(want));
    return 0;
}
