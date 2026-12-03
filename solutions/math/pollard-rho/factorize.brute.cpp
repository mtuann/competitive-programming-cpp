// Brute force for Library Checker Factorize: trial division by every d with d * d <= m.
// Exact for every input; its cost is about the square root of the second largest prime factor (or of
// the largest when it is below 1e14), so the generator keeps small and edge inputs in that range.
#include <cstdio>
#include <vector>
using namespace std;
typedef unsigned long long u64;
int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    while (q--) {
        u64 m;
        scanf("%llu", &m);
        vector<u64> ps;
        for (u64 d = 2; d * d <= m; ++d)
            while (m % d == 0) {
                ps.push_back(d);
                m /= d;
            }
        if (m > 1) ps.push_back(m);
        printf("%zu", ps.size());
        for (u64 p : ps) printf(" %llu", p);
        printf("\n");
    }
}
