// Brute force for Luogu P4357: all squared distances, sorted.
#include <algorithm>
#include <cstdio>
#include <functional>
#include <vector>
using namespace std;

int main() {
    int n, k;
    if (scanf("%d %d", &n, &k) != 2) return 0;
    vector<long long> x(n), y(n), d;
    for (int i = 0; i < n; ++i) scanf("%lld %lld", &x[i], &y[i]);
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < i; ++j) d.push_back((x[i] - x[j]) * (x[i] - x[j]) + (y[i] - y[j]) * (y[i] - y[j]));
    sort(d.begin(), d.end(), greater<long long>());
    printf("%lld\n", d[k - 1]);
    return 0;
}
