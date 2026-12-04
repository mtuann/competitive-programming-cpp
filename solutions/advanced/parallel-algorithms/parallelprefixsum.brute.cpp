// Brute force for the Parallel Prefix Sum Benchmark: the sequential left-to-right exclusive scan.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    long long acc = 0;
    for (int i = 0; i < n; ++i) {
        long long x;
        scanf("%lld", &x);
        printf("%lld%c", acc, i + 1 < n ? ' ' : '\n');
        acc += x;
    }
    return 0;
}
