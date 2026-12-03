// Brute force for Codeforces 896C Willem, Chtholly and Seniorious: generate the operations with the
// statement's rnd(), keep the array as a plain vector and do every operation element by element
// (sort a copy for the x-th smallest, fast power for the power sum). O(n log n) per operation.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

long long seed;
long long rnd() {
    long long ret = seed;
    seed = (seed * 7 + 13) % 1000000007LL;
    return ret;
}

long long power_mod(long long b, long long e, long long mod) {
    long long r = 1 % mod;
    b %= mod;
    for (; e > 0; e >>= 1, b = (long long)((__int128)b * b % mod))
        if (e & 1) r = (long long)((__int128)r * b % mod);
    return r;
}

int main() {
    long long n, m, vmax;
    cin >> n >> m >> seed >> vmax;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) a[i] = rnd() % vmax + 1;
    for (int i = 1; i <= m; ++i) {
        long long op = rnd() % 4 + 1, l = rnd() % n + 1, r = rnd() % n + 1, x, y = 0;
        if (l > r) swap(l, r);
        if (op == 3) x = rnd() % (r - l + 1) + 1;
        else x = rnd() % vmax + 1;
        if (op == 4) y = rnd() % vmax + 1;
        if (op == 1) {
            for (long long j = l; j <= r; ++j) a[j] += x;
        } else if (op == 2) {
            for (long long j = l; j <= r; ++j) a[j] = x;
        } else if (op == 3) {
            vector<long long> b(a.begin() + l, a.begin() + r + 1);
            sort(b.begin(), b.end());
            cout << b[x - 1] << '\n';
        } else {
            long long s = 0;
            for (long long j = l; j <= r; ++j) s = (s + power_mod(a[j], x, y)) % y;
            cout << s << '\n';
        }
    }
    return 0;
}
