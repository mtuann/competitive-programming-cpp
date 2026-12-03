// Brute force for CSES 3410 Maximum Manhattan Distances: after adding point i, compare it with every earlier
// point directly (|dx| + |dy|, no rotation). O(n^2).
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> x(n), y(n);
    long long best = 0;
    for (int i = 0; i < n; ++i) {
        scanf("%lld %lld", &x[i], &y[i]);
        for (int j = 0; j < i; ++j) {
            long long d = llabs(x[i] - x[j]) + llabs(y[i] - y[j]);
            if (d > best) best = d;
        }
        printf("%lld\n", best);
    }
    return 0;
}
