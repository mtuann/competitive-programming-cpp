// Brute force for Kattis Final Exam: every pair of distinct lengths (a from A, b from B), weighted
// by multiplicity; c^2 = a^2 + b^2 is checked with an exact integer square root (no parametrization).
// O(distinct(A) * distinct(B)).
#include <cmath>
#include <cstdio>
#include <map>
using namespace std;

int main() {
    int na, nb, nc;
    if (scanf("%d %d %d", &na, &nb, &nc) != 3) return 1;
    map<long long, long long> A, B, C;
    for (int i = 0; i < na; ++i) { long long x; scanf("%lld", &x); ++A[x]; }
    for (int i = 0; i < nb; ++i) { long long x; scanf("%lld", &x); ++B[x]; }
    for (int i = 0; i < nc; ++i) { long long x; scanf("%lld", &x); ++C[x]; }
    long long ans = 0;
    for (auto [a, ca] : A)
        for (auto [b, cb] : B) {
            long long s = a * a + b * b;
            long long r = (long long)sqrtl((long double)s);
            while (r * r > s) --r;
            while ((r + 1) * (r + 1) <= s) ++r;
            if (r * r != s) continue;
            auto it = C.find(r);
            if (it != C.end()) ans += ca * cb * it->second;
        }
    printf("%lld\n", ans);
    return 0;
}
