// Problem: Destroying Array
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/722/C
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/complement-and-reverse/destroyingarray/
// Assumes: positions 1..n as in the statement; a[0] and a[n + 1] are never restored (sentinels).
// Idea: read all destructions, then restore the elements in reverse order; a restored element is
// united with each restored neighbor, the DSU root keeps the segment sum, the answer is a running max.

#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

struct DSU {
    vector<int> parent;
    vector<long long> sum;  // segment sum, valid at the root
    explicit DSU(int n) : parent(n), sum(n, 0) { iota(parent.begin(), parent.end(), 0); }
    int find(int x) {
        while (parent[x] != x) x = parent[x] = parent[parent[x]];
        return x;
    }
    void unite(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return;
        parent[b] = a;
        sum[a] += sum[b];
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> a(n + 2, 0);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    vector<int> p(n + 1);
    for (int i = 1; i <= n; ++i) cin >> p[i];

    DSU dsu(n + 2);
    vector<bool> alive(n + 2, false);  // restored so far (sentinels 0 and n + 1 stay false)
    vector<long long> ans(n + 1, 0);   // ans[i] = answer after the first i destructions
    long long best = 0;                // ans[n] = 0: everything is destroyed
    for (int i = n; i >= 1; --i) {
        ans[i] = best;                 // state after destructions 1..i
        int x = p[i];                  // undo destruction i
        alive[x] = true;
        dsu.sum[x] = a[x];
        if (alive[x - 1]) dsu.unite(x - 1, x);
        if (alive[x + 1]) dsu.unite(x, x + 1);
        best = max(best, dsu.sum[dsu.find(x)]);
    }
    for (int i = 1; i <= n; ++i) cout << ans[i] << '\n';
    return 0;
}
