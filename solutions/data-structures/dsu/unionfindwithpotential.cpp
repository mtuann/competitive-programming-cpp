// Problem: Unionfind with Potential
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/unionfind_with_potential
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/dsu/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/dsu/unionfindwithpotential/
// Idea: a potential DSU over the group Z / 998244353: "a_u = a_v + x" is the relation pot[u] - pot[v] = x;
// unite answers 1 / 0 (a rejected relation is not stored), and diff answers a query inside one set.
// Indices: the judge numbers elements 0..N-1; the DSU has elements 1..N, so every index is read and shifted by +1.

#include <cstdio>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

struct Mod {
    static const unsigned M = 998244353;
    unsigned v = 0;
    Mod() = default;
    explicit Mod(unsigned x) : v(x % M) {}
    Mod operator+(Mod o) const { Mod r; r.v = v + o.v >= M ? v + o.v - M : v + o.v; return r; }
    Mod operator-() const { Mod r; r.v = v == 0 ? 0 : M - v; return r; }
    Mod operator-(Mod o) const { return *this + (-o); }
    bool operator==(Mod o) const { return v == o.v; }
};

template <class T>
struct PotentialDSU {
    vector<int> parent, size;
    vector<T> d;  // d[x] = pot[x] - pot[parent[x]]

    explicit PotentialDSU(int n) : parent(n + 1), size(n + 1, 1), d(n + 1, T{}) {
        iota(parent.begin(), parent.end(), 0);
    }

    int find(int x) {
        if (parent[x] == x) return x;
        int r = find(parent[x]);
        d[x] = d[x] + d[parent[x]];
        return parent[x] = r;
    }

    bool unite(int a, int b, T w) {
        int ra = find(a), rb = find(b);
        T da = d[a], db = d[b];
        if (ra == rb) return da - db == w;
        if (size[ra] < size[rb]) {
            swap(ra, rb);
            swap(da, db);
            w = -w;
        }
        parent[rb] = ra;
        d[rb] = da - db - w;
        size[ra] += size[rb];
        return true;
    }

    bool same(int a, int b) { return find(a) == find(b); }

    T diff(int a, int b) {
        find(a);
        find(b);
        return d[a] - d[b];
    }
};

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    PotentialDSU<Mod> dsu(n);
    while (q--) {
        int t, u, v;
        scanf("%d %d %d", &t, &u, &v);
        ++u, ++v;
        if (t == 0) {
            unsigned x;
            scanf("%u", &x);
            printf("%d\n", dsu.unite(u, v, Mod(x)) ? 1 : 0);  // a_u - a_v = x
        } else {
            if (!dsu.same(u, v)) printf("-1\n");
            else printf("%u\n", dsu.diff(u, v).v);
        }
    }
    return 0;
}
