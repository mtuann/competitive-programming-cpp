// Brute force for Traffic Lights (CSES 1163): keep the lights in a sorted vector and rescan every
// gap after each new light, O(n^2) in total.
#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int x, n;
    if (scanf("%d %d", &x, &n) != 2) return 0;
    vector<int> pos = {0, x};
    for (int i = 0; i < n; i++) {
        int p;
        scanf("%d", &p);
        pos.insert(lower_bound(pos.begin(), pos.end(), p), p);
        int best = 0;
        for (size_t j = 1; j < pos.size(); j++) best = max(best, pos[j] - pos[j - 1]);
        printf("%d%c", best, i + 1 < n ? ' ' : '\n');
    }
    return 0;
}
