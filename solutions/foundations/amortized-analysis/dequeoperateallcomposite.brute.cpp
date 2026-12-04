// Brute force for Deque Operate All Composite: keep the maps in a std::deque and apply them one by one, front first,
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
        if (t == 0 || t == 1) {
            long long a, b;
            scanf("%lld %lld", &a, &b);
            if (t == 0) d.push_front({a, b});
            else d.push_back({a, b});
        } else if (t == 2) {
            d.pop_front();
        } else if (t == 3) {
            d.pop_back();
        } else {
            long long x;
            scanf("%lld", &x);
            for (auto [a, b] : d) x = (a * x + b) % MOD;
            printf("%lld\n", x);
        }
    }
    return 0;
}
