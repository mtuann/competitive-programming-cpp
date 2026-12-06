// Brute force for Luogu P4111: every set of (rooms - 1) walls between adjacent rooms, checked for a tree.
#include <cstdio>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    char buf[16];
    vector<vector<int>> id(n, vector<int>(m, 0));
    int rooms = 0;
    for (int r = 0; r < n; ++r) {
        scanf("%s", buf);
        for (int c = 0; c < m; ++c)
            if (buf[c] == '.') id[r][c] = ++rooms;
    }
    if (rooms == 0) {  // no rooms: opening no wall is the one plan (the statement leaves this case open)
        puts("1");
        return 0;
    }
    vector<pair<int, int>> walls;
    for (int r = 0; r < n; ++r)
        for (int c = 0; c < m; ++c) {
            if (!id[r][c]) continue;
            if (r + 1 < n && id[r + 1][c]) walls.push_back({id[r][c], id[r + 1][c]});
            if (c + 1 < m && id[r][c + 1]) walls.push_back({id[r][c], id[r][c + 1]});
        }
    int w = static_cast<int>(walls.size());
    long long cnt = 0;
    for (int mask = 0; mask < (1 << w); ++mask) {
        if (__builtin_popcount(mask) != rooms - 1) continue;
        vector<int> dsu(rooms + 1);
        iota(dsu.begin(), dsu.end(), 0);
        bool ok = true;
        for (int i = 0; i < w && ok; ++i) {
            if (!(mask >> i & 1)) continue;
            int a = walls[i].first, b = walls[i].second;
            while (dsu[a] != a) a = dsu[a];
            while (dsu[b] != b) b = dsu[b];
            if (a == b) ok = false;
            else dsu[a] = b;
        }
        cnt += ok;  // n - 1 edges and no cycle: a spanning tree
    }
    printf("%lld\n", cnt % 1000000000LL);
    return 0;
}
