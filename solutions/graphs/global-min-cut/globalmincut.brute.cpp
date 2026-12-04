// Brute force for POJ 2914 Minimum Cut: for every test case try every vertex subset S that contains vertex 0 and not
// every vertex, and keep the smallest total C of the lines crossing S. O(2^N * M) per case: small inputs (N <= 12).
#include <climits>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    while (scanf("%d %d", &n, &m) == 2) {
        vector<int> a(m), b(m);
        vector<long long> c(m);
        for (int i = 0; i < m; ++i) scanf("%d %d %lld", &a[i], &b[i], &c[i]);
        long long best = LLONG_MAX;
        for (int mask = 1; mask < (1 << n) - 1; mask += 2) {  // vertex 0 always inside S
            long long cut = 0;
            for (int i = 0; i < m; ++i)
                if ((mask >> a[i] & 1) != (mask >> b[i] & 1)) cut += c[i];
            if (cut < best) best = cut;
        }
        printf("%lld\n", best);
    }
}
