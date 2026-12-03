// Checker for CSES 1111 Longest Palindrome: any longest palindromic substring is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// The answer must be a palindrome, must occur in s (KMP on answer + '#' + s), and must be as long as the
// brute force's answer; for max tests (<brute-output> empty) the optimal length is computed here by an
// independent method: binary search on the length with polynomial hashes, separately for odd and even
// lengths (a palindrome of length L contains one of length L - 2).
#include <cstdint>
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
    static constexpr ull M = (1ULL << 61) - 1, B = 911382323;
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
    ull get(int l, int r) const {  // [l, r)
        return (h[r] + M - mul(h[l], p[r - l])) % M;
    }
};

int best_length(const string &s) {
    int n = (int)s.size();
    string rs(s.rbegin(), s.rend());
    Hash hs(s), hr(rs);
    auto exists = [&](int len) {  // some palindrome of length len?
        for (int l = 0; l + len <= n; ++l)
            if (hs.get(l, l + len) == hr.get(n - l - len, n - l)) return true;
        return false;
    };
    int best = 0;
    for (int parity = 0; parity < 2; ++parity) {  // lengths 2t + 1 (parity 0) or 2t + 2 (parity 1)
        int lo = -1, hi = (n - 1 - parity) / 2;     // largest t with a palindrome of that length
        if (hi < 0) continue;
        while (lo < hi) {
            int mid = (lo + hi + 1) / 2;
            if (exists(2 * mid + 1 + parity)) lo = mid;
            else hi = mid - 1;
        }
        if (lo >= 0) best = max(best, 2 * lo + 1 + parity);
    }
    return best;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    string s, ans, ref, extra;
    in >> s;
    if (!(sol >> ans)) return reject("no answer printed");
    if (sol >> extra) return reject("extra output: " + extra.substr(0, 20));
    for (size_t a = 0, b = ans.size() - 1; a < b; ++a, --b)
        if (ans[a] != ans[b]) return reject("not a palindrome");
    string t = ans + '#' + s;  // occurrence check with the prefix function
    vector<int> pi(t.size(), 0);
    bool found = false;
    for (size_t i = 1; i < t.size(); ++i) {
        int j = pi[i - 1];
        while (j > 0 && t[i] != t[j]) j = pi[j - 1];
        if (t[i] == t[j]) ++j;
        pi[i] = j;
        if (j == (int)ans.size()) found = true;
    }
    if (!found) return reject("the answer is not a substring of s");
    int want = brute >> ref ? (int)ref.size() : best_length(s);
    if ((int)ans.size() != want)
        return reject("length " + to_string(ans.size()) + ", a longest palindrome has length " + to_string(want));
    return 0;
}
