// Brute force for CF 600E Lomsat gelral: for every vertex, count the colours of its subtree from scratch. O(n^2).
#include <iostream>
#include <vector>
using namespace std;
int n;
vector<vector<int>> adj;
vector<int> colour, cnt;
void collect(int v, int p) {
    cnt[colour[v]]++;
    for (int u : adj[v])
        if (u != p) collect(u, v);
}
vector<int> par;
void parents(int v, int p) {
    par[v] = p;
    for (int u : adj[v])
        if (u != p) parents(u, v);
}
int main() {
    cin >> n;
    colour.assign(n + 1, 0);
    adj.assign(n + 1, {});
    par.assign(n + 1, 0);
    for (int v = 1; v <= n; ++v) cin >> colour[v];
    for (int i = 0; i < n - 1; ++i) {
        int x, y;
        cin >> x >> y;
        adj[x].push_back(y);
        adj[y].push_back(x);
    }
    parents(1, 0);
    for (int v = 1; v <= n; ++v) {
        cnt.assign(n + 1, 0);
        collect(v, par[v]);
        int mx = 0;
        long long s = 0;
        for (int c = 1; c <= n; ++c) {
            if (cnt[c] > mx) mx = cnt[c], s = c;
            else if (cnt[c] == mx && mx > 0) s += c;
        }
        cout << s << (v < n ? ' ' : '\n');
    }
    return 0;
}
