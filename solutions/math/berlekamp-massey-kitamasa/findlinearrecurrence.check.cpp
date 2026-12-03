// Checker for Find Linear Recurrence: ./check <in> <sol-out> <brute-out>; exit 0 = accepted.
// Accepts any c_1..c_d in [0, MOD) that satisfies the recurrence on the whole input, with d equal to the
// brute force's minimal d. On max tests <brute-out> is empty: then only validity (and 0 <= d <= N) is checked.

#include <fstream>
#include <iostream>
#include <vector>

using namespace std;

static constexpr long long MOD = 998244353;

int main(int argc, char** argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n;
    in >> n;
    vector<long long> a(n);
    for (long long& x : a) in >> x;

    long long d;
    if (!(sol >> d) || d < 0 || d > n) { cerr << "bad d\n"; return 1; }
    vector<long long> c(d + 1, 0);
    for (int j = 1; j <= d; ++j) {
        if (!(sol >> c[j]) || c[j] < 0 || c[j] >= MOD) { cerr << "bad c_" << j << '\n'; return 1; }
    }
    string extra;
    if (sol >> extra) { cerr << "extra output\n"; return 1; }
    for (int i = static_cast<int>(d); i < n; ++i) {
        long long s = 0;
        for (int j = 1; j <= d; ++j) s = (s + c[j] * a[i - j]) % MOD;
        if (s != a[i]) { cerr << "recurrence fails at i = " << i << '\n'; return 1; }
    }
    long long best;
    if (bru >> best) {
        if (d != best) { cerr << "d = " << d << " but the minimum is " << best << '\n'; return 1; }
    }
    return 0;
}
