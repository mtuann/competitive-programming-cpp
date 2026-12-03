// Brute force for CSES 1133 Tree Distances II: a BFS from every vertex, O(n^2) (n <= a few hundred).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    for (int s = 1; s <= n; ++s) {
        vector<int> d(n + 1, -1), q = {s};
        d[s] = 0;
        long long sum = 0;
        for (int i = 0; i < (int)q.size(); ++i) {
            sum += d[q[i]];
            for (int v : adj[q[i]])
                if (d[v] < 0) d[v] = d[q[i]] + 1, q.push_back(v);
        }
        cout << sum << (s == n ? '\n' : ' ');
    }
    return 0;
}
