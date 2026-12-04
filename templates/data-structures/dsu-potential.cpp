// Template: Potential (weighted) DSU
// Signal: online relations "pot[a] - pot[b] = w" between pairs; detect contradictions, answer pot[a] - pot[b].
// Assumes: T is an abelian group with T{} as zero, binary +, binary -, unary - and == (long long, a modint,
//          or a xor wrapper for parity / bit relations); elements are 1..n (index 0 unused).
// Exposes: PotentialDSU<T> with find(x), unite(a, b, w), same(a, b), diff(a, b), component_size(x).
// Complexity: O(alpha(n)) amortized per operation (union by size + path compression); recursion depth <= log2(n).
// Main trap: in find, add the OLD parent's offset (after the recursive call) before re-pointing x to the root.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/dsu/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/dsu/unionfindwithpotential/

#include <iostream>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

template <class T>
struct PotentialDSU {
    vector<int> parent, size;
    vector<T> d;  // d[x] = pot[x] - pot[parent[x]]; after find(x), d[x] = pot[x] - pot[root]

    explicit PotentialDSU(int n) : parent(n + 1), size(n + 1, 1), d(n + 1, T{}) {
        iota(parent.begin(), parent.end(), 0);
    }

    int find(int x) {
        if (parent[x] == x) return x;
        int r = find(parent[x]);       // now d[parent[x]] = pot[parent[x]] - pot[r]
        d[x] = d[x] + d[parent[x]];    // offset to the old parent + old parent to the root
        return parent[x] = r;
    }

    // Adds "pot[a] - pot[b] = w". Returns false (and changes nothing) if it contradicts earlier relations.
    bool unite(int a, int b, T w) {
        int ra = find(a), rb = find(b);
        T da = d[a], db = d[b];        // pot[a] - pot[ra], pot[b] - pot[rb]
        if (ra == rb) return da - db == w;
        if (size[ra] < size[rb]) {     // same relation read from b's side: pot[b] - pot[a] = -w
            swap(ra, rb);
            swap(da, db);
            w = -w;
        }
        parent[rb] = ra;
        d[rb] = da - db - w;           // pot[rb] - pot[ra]
        size[ra] += size[rb];
        return true;
    }

    bool same(int a, int b) { return find(a) == find(b); }

    // pot[a] - pot[b]; only meaningful when same(a, b).
    T diff(int a, int b) {
        find(a);
        find(b);
        return d[a] - d[b];
    }

    int component_size(int x) { return size[find(x)]; }
};

int main() {
    PotentialDSU<long long> dsu(4);         // elements 1..4
    cout << dsu.unite(2, 1, 5) << '\n';     // pot2 - pot1 = 5: 1
    cout << dsu.unite(3, 2, -2) << '\n';    // pot3 - pot2 = -2: 1
    cout << dsu.diff(3, 1) << '\n';         // 3
    cout << dsu.unite(1, 3, 4) << '\n';     // contradicts pot1 - pot3 = -3: 0
    cout << dsu.same(1, 4) << '\n';         // 0
    return 0;
}
