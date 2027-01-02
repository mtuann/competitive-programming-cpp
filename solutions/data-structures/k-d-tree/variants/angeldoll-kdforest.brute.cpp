// Brute force for Luogu P4169: scan all known points for every query.
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<pair<int, int>> p(n);
    for (auto& q : p) scanf("%d %d", &q.first, &q.second);
    while (m--) {
        int t, x, y, best = 1 << 30;
        scanf("%d %d %d", &t, &x, &y);
        if (t == 1) {
            p.push_back({x, y});
            continue;
        }
        for (auto& q : p) best = min(best, abs(q.first - x) + abs(q.second - y));
        printf("%d\n", best);
    }
    return 0;
}
