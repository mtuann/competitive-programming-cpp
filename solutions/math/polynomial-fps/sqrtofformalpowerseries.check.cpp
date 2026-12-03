// Checker for Sqrt of Formal Power Series: several roots are valid (the sign, and the coefficients that the
// truncation leaves free when A has leading zeros). Usage: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// Accept "-1" only if the reference says -1 (or, on max tests without a reference, if the rule says so:
// odd lowest power, or a lowest coefficient that is not a square); otherwise the N printed values must
// square to A modulo x^N (max tests: the first 3000 coefficients).
#include <cstdio>
#include <fstream>
#include <string>
#include <vector>
using namespace std;

const long long MOD = 998244353;
long long pw(long long b, long long e) {
    long long r = 1;
    for (b %= MOD; e > 0; e >>= 1, b = b * b % MOD)
        if (e & 1) r = r * b % MOD;
    return r;
}

int main(int argc, char** argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), ref(argv[3]);
    int n;
    in >> n;
    vector<long long> a(n);
    for (auto& x : a) in >> x;
    string first, ref_first;
    bool has_ref = static_cast<bool>(ref >> ref_first);
    if (!(sol >> first)) return 1;
    int t = 0;
    while (t < n && a[t] == 0) ++t;
    bool exists = t == n || (t % 2 == 0 && pw(a[t], (MOD - 1) / 2) == 1);
    if (has_ref && (ref_first == "-1") == exists) return 1;            // the reference disagrees with the rule
    if (first == "-1") return exists ? 1 : 0;
    if (!exists) return 1;
    vector<long long> g(n);
    g[0] = stoll(first);
    for (int i = 1; i < n; ++i)
        if (!(sol >> g[i])) return 1;
    for (auto x : g)
        if (x < 0 || x >= MOD) return 1;
    // (G^2)_i = a_i for every i < N (on max tests only for i < 3000, to stay fast).
    int lim = n > 3000 ? 3000 : n;
    for (int i = 0; i < lim; ++i) {
        long long s2 = 0;
        for (int j = 0; j <= i; ++j) s2 = (s2 + g[j] * g[i - j]) % MOD;
        if (s2 != a[i]) return 1;
    }
    return 0;
}
