// Problem: Codeforces 348D - Turtles
// Judge: Codeforces (https://codeforces.com/problemset/problem/348/D)
// Topic: LGV lemma with two paths (topics/math/matrix-tree-lgv)
// Input: n m (2 <= n, m <= 3000), then n rows of '.' and '#'; (1, 1) and (n, m) are empty.
// Output: the number of pairs of paths (1, 1) -> (n, m), steps down or right, sharing only the two corners, mod 1e9 + 7.
// Idea: such a pair leaves (1, 1) through (1, 2) and (2, 1) and enters (n, m) from (n - 1, m) and (n, m - 1);
//       by LGV the answer is f(A1, B1) f(A2, B2) - f(A1, B2) f(A2, B1) with A1 = (1, 2), A2 = (2, 1),
//       B1 = (n - 1, m), B2 = (n, m - 1), where f counts monotone paths avoiding obstacles.

#include <cstdio>
#include <vector>

using namespace std;

const long long MOD = 1000000007LL;
int n, m;
vector<char> grid;  // grid[r * m + c], 0-based
vector<int> ways;   // reused for both sources

void count_from(int sr, int sc) {  // ways[r * m + c] = paths (sr, sc) -> (r, c), 0-based coordinates
    fill(ways.begin(), ways.end(), 0);
    if (grid[sr * m + sc] == '#') return;
    ways[sr * m + sc] = 1;
    for (int r = sr; r < n; ++r)
        for (int c = sc; c < m; ++c) {
            int id = r * m + c;
            if (grid[id] == '#' || (r == sr && c == sc)) continue;
            long long w = 0;
            if (r > sr) w += ways[id - m];
            if (c > sc) w += ways[id - 1];
            ways[id] = static_cast<int>(w % MOD);
        }
}

int main() {
    if (scanf("%d %d", &n, &m) != 2) return 0;
    grid.assign(static_cast<size_t>(n) * m, '.');
    vector<char> row(m + 1);
    for (int r = 0; r < n; ++r) {
        if (scanf("%s", row.data()) != 1) return 0;
        for (int c = 0; c < m; ++c) grid[r * m + c] = row[c];
    }
    ways.assign(static_cast<size_t>(n) * m, 0);
    int b1 = (n - 2) * m + (m - 1), b2 = (n - 1) * m + (m - 2);  // (n - 1, m) and (n, m - 1), 1-based
    count_from(0, 1);                                              // A1 = (1, 2)
    long long a1b1 = ways[b1], a1b2 = ways[b2];
    count_from(1, 0);                                              // A2 = (2, 1)
    long long a2b1 = ways[b1], a2b2 = ways[b2];
    printf("%lld\n", ((a1b1 * a2b2 - a1b2 * a2b1) % MOD + MOD) % MOD);
    return 0;
}
