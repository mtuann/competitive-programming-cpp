// Brute force for Codeforces 348D: list every path (n + m small), count unordered pairs meeting only at the corners.
#include <cstdio>
#include <vector>

using namespace std;

int n, m;
vector<char> g;
vector<vector<int>> all;  // each path as its list of cells
vector<int> cur;

void walk(int r, int c) {
    if (g[r * m + c] == '#') return;
    cur.push_back(r * m + c);
    if (r == n - 1 && c == m - 1) all.push_back(cur);
    if (r + 1 < n) walk(r + 1, c);
    if (c + 1 < m) walk(r, c + 1);
    cur.pop_back();
}

int main() {
    if (scanf("%d %d", &n, &m) != 2) return 0;
    g.assign(n * m, '.');
    char buf[64];
    for (int r = 0; r < n; ++r) {
        scanf("%s", buf);
        for (int c = 0; c < m; ++c) g[r * m + c] = buf[c];
    }
    walk(0, 0);
    long long cnt = 0;
    for (size_t i = 0; i < all.size(); ++i)
        for (size_t j = i + 1; j < all.size(); ++j) {
            vector<char> seen(n * m, 0);
            for (int x : all[i]) seen[x] = 1;
            int common = 0;
            for (int x : all[j]) common += seen[x];
            if (common == 2) ++cnt;  // only (1, 1) and (n, m)
        }
    printf("%lld\n", cnt % 1000000007LL);
    return 0;
}
