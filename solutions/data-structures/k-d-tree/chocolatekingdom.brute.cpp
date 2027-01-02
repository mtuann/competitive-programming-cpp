// Brute force for Luogu P4475: test every chocolate for every person.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> x(n), y(n), h(n);
    for (int i = 0; i < n; ++i) scanf("%lld %lld %lld", &x[i], &y[i], &h[i]);
    while (m--) {
        long long a, b, c, s = 0;
        scanf("%lld %lld %lld", &a, &b, &c);
        for (int i = 0; i < n; ++i) if (a * x[i] + b * y[i] < c) s += h[i];
        printf("%lld\n", s);
    }
    return 0;
}
