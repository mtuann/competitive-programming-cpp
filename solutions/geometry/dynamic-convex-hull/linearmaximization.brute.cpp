// Brute force for ABC244 Ex: try every point of the set for every query, O(Q^2).
#include <algorithm>
#include <cstdio>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    vector<pair<long long, long long>> p;
    while (q--) {
        long long x, y, a, b;
        scanf("%lld %lld %lld %lld", &x, &y, &a, &b);
        p.push_back({x, y});
        long long best = a * x + b * y;
        for (auto& t : p) best = max(best, a * t.first + b * t.second);
        printf("%lld\n", best);
    }
    return 0;
}
