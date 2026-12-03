// Problem: School Excursion
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1706/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/bit-parallelism/schoolexcursion/
// Idea: children who must go together form connected components (DSU, children 1..n). The possible numbers
//   of children at Korkeasaari are the subset sums of the component sizes. Equal sizes are grouped (at most
//   446 distinct sizes for n = 1e5) and c equal sizes are split into pieces of 1, 2, 4, ... copies, the last
//   one smaller; each piece is one shift-OR on a std::bitset: O(n sqrt(n) / 64).

#include <bitset>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>

using namespace std;

const int MAXN = 100000;

struct DSU {
    vector<int> parent, size;
    explicit DSU(int n) : parent(n + 1), size(n + 1, 1) { iota(parent.begin(), parent.end(), 0); }
    int find(int x) { return parent[x] == x ? x : parent[x] = find(parent[x]); }
    void unite(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return;  // also a pair (a, a) and a repeated pair
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    DSU dsu(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        dsu.unite(a, b);
    }
    vector<int> cnt(n + 1, 0);  // cnt[s] = number of components of size s
    for (int v = 1; v <= n; ++v)
        if (dsu.find(v) == v) cnt[dsu.size[v]]++;

    bitset<MAXN + 1> reach;  // bit k: k children can go; sums 0..MAXN need MAXN + 1 bits
    reach[0] = 1;
    for (int s = 1; s <= n; ++s)
        for (int p = 1, c = cnt[s]; c > 0; p *= 2) {
            int take = min(p, c);  // a piece of `take` components of size s
            reach |= reach << (take * s);
            c -= take;
        }

    string out(n, '0');
    for (int k = 1; k <= n; ++k)
        if (reach[k]) out[k - 1] = '1';
    cout << out << '\n';
    return 0;
}
