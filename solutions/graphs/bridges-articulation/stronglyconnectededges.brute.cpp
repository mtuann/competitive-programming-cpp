// Brute force for CSES 2177 Strongly Connected Edges: tries all 2^m orientations (m <= 20) and prints the first
// strongly connected one, or IMPOSSIBLE. It does not use Robbins' theorem, so it also checks the theorem.
// Only for the small and edge tests.
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int n, m;
vector<pair<int, int>> e;

bool reachesAll(unsigned mask, bool reversed) {
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        auto [a, b] = e[i];
        if ((mask >> i & 1) != (unsigned)reversed) swap(a, b);
        adj[a].push_back(b);
    }
    vector<char> seen(n + 1, 0);
    vector<int> st{1};
    seen[1] = 1;
    int cnt = 1;
    while (!st.empty()) {
        int v = st.back();
        st.pop_back();
        for (int w : adj[v])
            if (!seen[w]) seen[w] = 1, ++cnt, st.push_back(w);
    }
    return cnt == n;
}

int main() {
    cin >> n >> m;
    e.resize(m);
    for (auto &[a, b] : e) cin >> a >> b;
    for (unsigned mask = 0; mask < (1u << m); ++mask) {
        if (reachesAll(mask, false) && reachesAll(mask, true)) {
            for (int i = 0; i < m; ++i) {
                auto [a, b] = e[i];
                if (mask >> i & 1) swap(a, b);
                cout << a << ' ' << b << '\n';
            }
            return 0;
        }
    }
    cout << "IMPOSSIBLE\n";
}
