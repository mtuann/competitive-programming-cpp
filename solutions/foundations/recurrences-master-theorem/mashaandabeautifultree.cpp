// Codeforces 1741D - Masha and a Beautiful Tree: fix both halves recursively, then the root of the
// part has no choice: swap exactly when the left half holds the larger values. Each call returns the
// min and max of its part, O(1) work besides the two calls: T(m) = 2T(m/2) + O(1) = Theta(m).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/recurrences-master-theorem/
#include <cstdio>
#include <vector>

using namespace std;

vector<int> p;
int swaps;
bool ok;

// Leaves l..r-1 (0-based, r - l a power of two). Returns {min, max} of the values in the part.
pair<int, int> solve(int l, int r) {
    if (r - l == 1) return {p[l], p[l]};
    int mid = (l + r) / 2;
    auto L = solve(l, mid), R = solve(mid, r);
    // After fixing, each half is sorted; the part is sorted iff one half lies entirely below the other.
    if (L.second < R.first) {
        // already in order
    } else if (R.second < L.first) {
        ++swaps;  // swap the two children of this vertex
    } else {
        ok = false;  // the value ranges interleave: no order of the halves works
    }
    return {min(L.first, R.first), max(L.second, R.second)};
}

int main() {
    int t;
    scanf("%d", &t);
    while (t--) {
        int m;
        scanf("%d", &m);
        p.assign(m, 0);
        for (auto &x : p) scanf("%d", &x);
        swaps = 0;
        ok = true;
        solve(0, m);
        printf("%d\n", ok ? swaps : -1);
    }
    return 0;
}
