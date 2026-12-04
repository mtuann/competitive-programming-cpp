// Brute force for UVa 10989 Bomb, Divide and Conquer: for every case try every set S of cities that contains city 1
// and not every city; the answer is the smallest total cost of the roads leaving S. O(2^n * m): small inputs (n <= 12).
#include <climits>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int cases;
    scanf("%d", &cases);
    for (int tc = 1; tc <= cases; ++tc) {
        int n, m;
        scanf("%d %d", &n, &m);
        vector<int> a(m), b(m);
        vector<long long> c(m);
        for (int i = 0; i < m; ++i) scanf("%d %d %lld", &a[i], &b[i], &c[i]);
        long long best = LLONG_MAX;
        for (int mask = 1; mask < (1 << n) - 1; mask += 2) {  // city 1 = bit 0, always inside S
            long long cut = 0;
            for (int i = 0; i < m; ++i)
                if ((mask >> (a[i] - 1) & 1) != (mask >> (b[i] - 1) & 1)) cut += c[i];
            if (cut < best) best = cut;
        }
        printf("Case #%d: %lld\n", tc, best);
    }
}
