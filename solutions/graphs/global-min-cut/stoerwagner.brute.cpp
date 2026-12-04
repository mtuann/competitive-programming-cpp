// Brute force for Luogu P5632: try every vertex set S containing vertex 1 and not every vertex; print the smallest
// total weight of the edges leaving S. O(2^n * m): small inputs (n <= 12).
#include <climits>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<int> a(m), b(m);
    vector<long long> w(m);
    for (int i = 0; i < m; ++i) scanf("%d %d %lld", &a[i], &b[i], &w[i]);
    long long best = LLONG_MAX;
    for (int mask = 1; mask < (1 << n) - 1; mask += 2) {
        long long cut = 0;
        for (int i = 0; i < m; ++i)
            if ((mask >> (a[i] - 1) & 1) != (mask >> (b[i] - 1) & 1)) cut += w[i];
        if (cut < best) best = cut;
    }
    printf("%lld\n", best);
}
