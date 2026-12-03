// Brute force for Library Checker Primitive Root (small and edge inputs, p <= 10^12): for g = 1, 2, ...
// compute the order of g as the smallest divisor d of p - 1 with g^d = 1 (all divisors by trial
// division, no prime-divisor shortcut) and print the first g of order p - 1.
#include <cstdio>
#include <vector>
using namespace std;
typedef unsigned long long u64;
u64 pw(u64 a, u64 e, u64 m) {
    u64 r = 1 % m;
    for (a %= m; e; e >>= 1, a = (unsigned __int128)a * a % m)
        if (e & 1) r = (unsigned __int128)r * a % m;
    return r;
}
int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    while (q--) {
        u64 p;
        scanf("%llu", &p);
        u64 n = p - 1;
        vector<u64> divs;
        for (u64 d = 1; d * d <= n; ++d)
            if (n % d == 0) {
                divs.push_back(d);
                if (d != n / d) divs.push_back(n / d);
            }
        for (u64 g = 1; g < p || p == 2; ++g) {
            u64 order = n;
            for (u64 d : divs)
                if (d < order && pw(g, d, p) == 1) order = d;
            if (order == n) {
                printf("%llu\n", g);
                break;
            }
        }
    }
}
