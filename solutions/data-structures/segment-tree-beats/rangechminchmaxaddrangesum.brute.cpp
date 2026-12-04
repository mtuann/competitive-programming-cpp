// Brute force for Library Checker Range Chmin Chmax Add Range Sum: a plain array, 0-based [l, r) as in the input.
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    vector<long long> a(n);
    for (auto &x : a) scanf("%lld", &x);
    while (q--) {
        int type, l, r;
        scanf("%d %d %d", &type, &l, &r);
        if (type == 3) {
            long long s = 0;
            for (int i = l; i < r; ++i) s += a[i];
            printf("%lld\n", s);
            continue;
        }
        long long b;
        scanf("%lld", &b);
        for (int i = l; i < r; ++i) a[i] = type == 0 ? min(a[i], b) : type == 1 ? max(a[i], b) : a[i] + b;
    }
    return 0;
}
