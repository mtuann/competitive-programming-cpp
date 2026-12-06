// Checker for CSES 1134 Prüfer Code: ./check <in> <sol-out> <brute-out>; exit 0 = accepted.
// The edges may come in any order and either direction. The checker does not trust the brute force: it checks
// that the output is n - 1 edges on 1..n forming a tree, and that this tree's Prüfer code (recomputed by the
// definition with a min-heap of leaves) is the input code. On small tests it also compares the edge set
// with the brute force's.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <numeric>
#include <queue>
#include <set>
#include <utility>
#include <vector>
using namespace std;

using Edges = vector<pair<int, int>>;

bool read_edges(ifstream& f, int n, Edges& e) {
    int a, b;
    while (f >> a >> b) {
        if (a < 1 || a > n || b < 1 || b > n || a == b) return false;
        e.push_back({min(a, b), max(a, b)});
    }
    sort(e.begin(), e.end());
    return true;
}

int main(int argc, char** argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n;
    in >> n;
    vector<int> code(n - 2);
    for (int& x : code) in >> x;
    Edges e;
    if (!read_edges(sol, n, e) || (int)e.size() != n - 1) {
        cerr << "not n - 1 valid edges\n";
        return 1;
    }
    vector<int> dsu(n + 1);
    iota(dsu.begin(), dsu.end(), 0);
    auto find = [&](int x) {  // iterative with path halving: the tree may be a path of 2 * 10^5 vertices
        while (dsu[x] != x) x = dsu[x] = dsu[dsu[x]];
        return x;
    };
    vector<set<int>> nb(n + 1);
    for (auto [a, b] : e) {
        if (find(a) == find(b)) {
            cerr << "cycle or repeated edge\n";
            return 1;
        }
        dsu[find(a)] = find(b);
        nb[a].insert(b), nb[b].insert(a);
    }
    priority_queue<int, vector<int>, greater<int>> leaves;
    for (int v = 1; v <= n; ++v)
        if (nb[v].size() == 1) leaves.push(v);
    for (int i = 0; i < n - 2; ++i) {
        int leaf = leaves.top();
        leaves.pop();
        int x = *nb[leaf].begin();
        if (x != code[i]) {
            cerr << "code differs at position " << i + 1 << ": tree gives " << x << ", input has " << code[i] << '\n';
            return 1;
        }
        nb[x].erase(leaf);
        if (nb[x].size() == 1) leaves.push(x);
    }
    Edges b;
    if (read_edges(bru, n, b) && !b.empty() && b != e) {
        cerr << "edge set differs from the brute force\n";
        return 1;
    }
    return 0;
}
