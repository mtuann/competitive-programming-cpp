// Brute force for CSES Concert Tickets: scan all unsold tickets for every customer, O(n) per customer.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> h(n);
    vector<char> sold(n, 0);
    for (auto& x : h) scanf("%lld", &x);
    while (m--) {
        long long t;
        scanf("%lld", &t);
        int best = -1;
        for (int i = 0; i < n; ++i)
            if (!sold[i] && h[i] <= t && (best < 0 || h[i] > h[best])) best = i;
        if (best < 0) puts("-1");
        else sold[best] = 1, printf("%lld\n", h[best]);
    }
    return 0;
}
