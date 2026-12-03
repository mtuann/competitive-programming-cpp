// Stress test: xor_convolution against the O(n^2) definition modulo 998244353 for every length 1..2^7,
// with values up to the modulus; fwht_xor(inverse) undoes fwht_xor; the demo example.
#define main template_demo_main
#include "fwht-xor-convolution.cpp"
#undef main

#include <random>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main() {
    {
        vector<Mint> c = xor_convolution({1, 2, 3, 4}, {4, 3, 2, 1});
        int want[] = {20, 22, 28, 30};
        for (int i = 0; i < 4; ++i) assert(c[i].value == want[i]);
    }
    for (int it = 0; it < 600; ++it) {
        int n = 1 << (int)rnd(0, 7);
        long long V = it % 2 ? 3 : MOD - 1;
        vector<Mint> a(n), b(n);
        for (auto& x : a) x = Mint(rnd(-V, V));
        for (auto& x : b) x = Mint(rnd(-V, V));
        vector<Mint> want(n, 0);
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j) want[i ^ j] += a[i] * b[j];
        vector<Mint> got = xor_convolution(a, b);
        for (int i = 0; i < n; ++i) assert(got[i].value == want[i].value);
        vector<Mint> t = a;
        fwht_xor(t, false);
        fwht_xor(t, true);
        for (int i = 0; i < n; ++i) assert(t[i].value == a[i].value);
    }
    cout << "ok\n";
    return 0;
}
