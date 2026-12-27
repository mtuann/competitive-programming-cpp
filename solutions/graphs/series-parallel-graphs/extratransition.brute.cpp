// Brute force for Codeforces 2206G Extra Transition, straight from the statement: list every simple path from 1 to n,
// check the two conditions of "well-designed", then try every missing edge and check again. It knows nothing about
// series-parallel graphs. O(n^2 * number of simple paths): n <= 8 or so.
#include <iostream>
#include <vector>
using namespace std;

int n;
vector<vector<char>> has, before;
vector<char> on, used;
vector<int> path;

void dfs(int v) {
    on[v] = 1, path.push_back(v);
    if (v == n) {
        for (size_t i = 0; i < path.size(); ++i) {
            used[path[i]] = 1;
            for (size_t j = i + 1; j < path.size(); ++j) before[path[i]][path[j]] = 1;
        }
    } else {
        for (int x = 1; x <= n; ++x)
            if (has[v][x] && !on[x]) dfs(x);
    }
    on[v] = 0, path.pop_back();
}

bool well_designed() {
    before.assign(n + 1, vector<char>(n + 1, 0));
    on.assign(n + 1, 0), used.assign(n + 1, 0);
    dfs(1);
    for (int i = 2; i < n; ++i) {
        if (!used[i]) return false;
        for (int j = i + 1; j < n; ++j)
            if (before[i][j] && before[j][i]) return false;
    }
    return true;
}

int main() {
    int t;
    cin >> t;
    while (t--) {
        int m;
        cin >> n >> m;
        vector<long long> w(n + 1);
        for (int i = 1; i <= n; ++i) cin >> w[i];
        has.assign(n + 1, vector<char>(n + 1, 0));
        for (int i = 0; i < m; ++i) {
            int a, b;
            cin >> a >> b;
            has[a][b] = has[b][a] = 1;
        }
        if (!well_designed()) {
            cout << "bad\n";
            continue;
        }
        long long sum = 0;
        for (int i = 1; i <= n; ++i)
            for (int j = i + 1; j <= n; ++j) {
                if (has[i][j]) continue;
                has[i][j] = has[j][i] = 1;
                if (well_designed()) sum += w[i] * w[j];
                has[i][j] = has[j][i] = 0;
            }
        cout << sum << '\n';
    }
    return 0;
}
