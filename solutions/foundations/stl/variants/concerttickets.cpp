// Problem: Concert Tickets (CSES 1091), union-find version
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1091
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/stl/concerttickets/
// Convention: prices sorted into h[1..n] (1-based); slot 0 is a sentinel meaning "no ticket".
// Idea: sort the prices once. For budget t, p = upper_bound(t) - 1 is the last slot with price <= t.
//       find(p) jumps to the largest unsold slot <= p (parent[i] = i while slot i is unsold; selling
//       slot i sets parent[i] = i - 1). find returns 0 when every cheaper ticket is sold: print -1.
// Complexity: O(n log n) for the sort, O(log n) binary search + near-constant find per customer.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

vector<int> parent;

int find(int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];  // path halving
        x = parent[x];
    }
    return x;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<int> h(n + 1, 0);
    for (int i = 1; i <= n; ++i) cin >> h[i];
    sort(h.begin() + 1, h.end());
    parent.resize(n + 1);
    for (int i = 0; i <= n; ++i) parent[i] = i;

    for (int j = 0; j < m; ++j) {
        int t;
        cin >> t;
        int p = int(upper_bound(h.begin() + 1, h.end(), t) - h.begin()) - 1;  // last slot with h <= t
        int s = find(p);
        if (s == 0) {
            cout << -1 << '\n';
        } else {
            cout << h[s] << '\n';
            parent[s] = s - 1;          // sold: later searches skip to the left
        }
    }
    return 0;
}
