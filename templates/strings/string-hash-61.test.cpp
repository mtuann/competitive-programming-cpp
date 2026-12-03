// Stress test: StringHash (mod 2^61 - 1) against direct string comparison and a BigInt-free reference.
#define main template_demo_main
#include "string-hash-61.cpp"
#undef main

#include <cassert>

// Horner hash of t mod 2^61 - 1 with the same base: what get(l, r) must equal.
uint64_t direct(const string &t) {
    uint64_t h = 0;
    for (char c : t) {
        h = StringHash::mul(h, StringHash::BASE) + (unsigned char)c + 1;
        if (h >= StringHash::MOD) h -= StringHash::MOD;
    }
    return h;
}

int brute_lcp(const string &s, int a, int b) {
    int k = 0;
    while (a + k < (int)s.size() && b + k < (int)s.size() && s[a + k] == s[b + k]) ++k;
    return k;
}

int main() {
    // mul against __int128 % MOD on extreme values.
    const uint64_t M = StringHash::MOD;
    uint64_t xs[] = {0, 1, 2, M - 1, M - 2, (1ULL << 60), 1234567890123456789ULL % M};
    for (uint64_t a : xs)
        for (uint64_t b : xs) assert(StringHash::mul(a, b) == (uint64_t)((__uint128_t)a * b % M));
    assert(StringHash::BASE >= 256 && StringHash::BASE < M);

    mt19937_64 rng(7);
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + (int)(rng() % 24);
        int sigma = 1 + (int)(rng() % 3);
        string s(n, 'a');
        for (auto &c : s) c = char('a' + rng() % sigma);
        StringHash h(s);
        for (int q = 0; q < 30; ++q) {
            int l1 = (int)(rng() % n), l2 = (int)(rng() % n);
            int len = (int)(rng() % (n - max(l1, l2) + 1));
            assert(h.get(l1, l1 + len) == direct(s.substr(l1, len)));
            bool same = s.compare(l1, len, s, l2, len) == 0;
            assert((h.get(l1, l1 + len) == h.get(l2, l2 + len)) == same);
            assert(h.lcp(l1, l2) == brute_lcp(s, l1, l2));
            int r1 = l1 + (int)(rng() % (n - l1 + 1)), r2 = l2 + (int)(rng() % (n - l2 + 1));
            assert(h.less_than(l1, r1, l2, r2) == (s.substr(l1, r1 - l1) < s.substr(l2, r2 - l2)));
        }
        assert(h.lcp(0, n) == 0 && h.lcp(n, n) == 0);
    }
    // The page's examples.
    StringHash a("abcababcab");
    assert(a.get(0, 2) == a.get(8, 10) && a.get(0, 5) == a.get(5, 10) && a.get(0, 3) != a.get(7, 10));
    assert(a.lcp(0, 5) == 5 && a.lcp(2, 7) == 3);
    // Thue-Morse strings of length 1024: they collide mod 2^64 for every odd base, not here.
    string S(1024, 'a'), T(1024, 'b');
    for (int i = 0; i < 1024; ++i)
        if (__builtin_popcount(i) & 1) S[i] = 'b', T[i] = 'a';
    StringHash st(S + T);
    assert(st.get(0, 1024) != st.get(1024, 2048));
    cout << "string-hash-61: all tests passed\n";
    return 0;
}
