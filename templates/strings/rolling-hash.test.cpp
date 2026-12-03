// Test: RollingHash (unsigned 64-bit overflow = arithmetic mod 2^64, fixed base) against direct comparison
// on random strings, and the two anti-hash constructions the topic page proves: Thue-Morse strings of
// length 1024 collide for EVERY odd base, and with an even base any strings that differ only before
// their last 64 characters collide.
#define main template_demo_main
#include "rolling-hash.cpp"
#undef main

#include <cassert>
#include <random>

unsigned long long direct(const string &t, unsigned long long base) {
    unsigned long long h = 0;
    for (char c : t) h = h * base + (unsigned long long)(c + 1);
    return h;
}

string thue_morse(int n, bool complement) {
    string w(n, 'a');
    for (int i = 0; i < n; ++i)
        if ((__builtin_popcount(i) & 1) != complement) w[i] = 'b';
    return w;
}

int main() {
    mt19937_64 rng(11);
    for (int round = 0; round < 2000; ++round) {
        int n = 1 + (int)(rng() % 20);
        string s(n, 'a');
        for (auto &c : s) c = char('a' + rng() % 3);
        RollingHash h(s);
        for (int q = 0; q < 20; ++q) {
            int l1 = (int)(rng() % n), l2 = (int)(rng() % n);
            int len = (int)(rng() % (n - max(l1, l2) + 1));
            assert(h.get(l1, l1 + len) == direct(s.substr(l1, len), RollingHash::BASE));
            if (s.compare(l1, len, s, l2, len) == 0) assert(h.get(l1, l1 + len) == h.get(l2, l2 + len));
        }
    }
    // Thue-Morse: the template's fixed base, and 1000 random odd bases, all collide at length 1024.
    string S = thue_morse(1024, false), T = thue_morse(1024, true);
    assert(S != T);
    RollingHash st(S + T);
    assert(st.get(0, 1024) == st.get(1024, 2048));
    for (int t = 0; t < 1000; ++t) {
        unsigned long long b = rng() | 1;
        assert(direct(S, b) == direct(T, b));
    }
    // At length 512 some odd bases still separate them (the bound needs k = 10).
    int separated = 0;
    for (int t = 0; t < 1000; ++t) {
        unsigned long long b = rng() | 1;
        separated += direct(thue_morse(512, false), b) != direct(thue_morse(512, true), b);
    }
    assert(separated > 0);
    // Even base: B^64 = 0 (mod 2^64), so the first of 65 characters does not matter.
    for (int t = 0; t < 1000; ++t) {
        unsigned long long b = rng() & ~1ULL;
        assert(direct("x" + string(64, 'q'), b) == direct("y" + string(64, 'q'), b));
    }
    cout << "rolling-hash: all tests passed (and the anti-hash collisions hold)\n";
    return 0;
}
