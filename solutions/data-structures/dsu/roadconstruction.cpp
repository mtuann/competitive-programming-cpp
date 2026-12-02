// Problem: Road Construction
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1676
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/dsu/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/dsu/roadconstruction/
// Idea: one DSU over the cities; a road that joins two different sets lowers the
// component count by one, and the new root's size is a candidate for the largest.
// Indices: cities are 0-based (DSU over 0..n-1); each road is converted once after reading.

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

struct DSU {
    vector<int> parent;
    vector<int> size;

    explicit DSU(int n) : parent(n), size(n, 1) {
        iota(parent.begin(), parent.end(), 0);
    }

    int find(int x) {
        if (parent[x] == x) {
            return x;
        }
        return parent[x] = find(parent[x]);
    }

    bool unite(int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b) {
            return false;
        }
        if (size[a] < size[b]) {
            swap(a, b);
        }
        parent[b] = a;
        size[a] += size[b];
        return true;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    DSU dsu(n);
    int components = n;
    int largest = 1;
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        --a, --b;  // 1-based cities -> 0-based, once
        if (dsu.unite(a, b)) {
            --components;
            largest = max(largest, dsu.size[dsu.find(a)]);
        }
        cout << components << ' ' << largest << '\n';
    }
    return 0;
}
