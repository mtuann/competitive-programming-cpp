// Brute force for Queue Operate All Composite: keep the maps in a deque and apply them one by one, front first,
// on every question. O(Q^2) in the worst case.
#include <cstdio>
#include <deque>
#include <utility>

using namespace std;

int main() {
    const long long MOD = 998244353;
    int q;
    if (scanf("%d", &q) != 1) return 0;
    deque<pair<long long, long long>> d;
    for (int i = 0; i < q; ++i) {
        int t;
        scanf("%d", &t);
        if (t == 0) {
            long long a, b;
            scanf("%lld %lld", &a, &b);
            d.push_back({a, b});
        } else if (t == 1) {
            d.pop_front();
        } else {
            long long x;
            scanf("%lld", &x);
            for (auto [a, b] : d) x = (a * x + b) % MOD;
            printf("%lld\n", x);
        }
    }
    return 0;
}
