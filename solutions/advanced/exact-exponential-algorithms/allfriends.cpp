// Kattis "All Friends" (https://open.kattis.com/problems/friends), CTU Open 2005.
// Input: several instances, separated by empty lines, until the end of the input; each is "n m" then m lines
// "a b" (1 <= n <= 128, 0 <= m <= n(n-1)/2, 1 <= a, b <= n, a != b, each pair at most once). Time limit 1 s.
// Output per instance: the number of maximal cliques (maximal sets of friends), or the line
// "Too many maximal sets of friends." when that number exceeds 1000.
// Solution: Bron-Kerbosch with Tomita pivoting on 128-bit vertex sets, stopped at the 1001st maximal clique.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/exact-exponential-algorithms/

#include <cstdio>
#include <vector>

using namespace std;

using u64 = unsigned long long;
constexpr int W = 2;                                     // n <= 128

struct VSet {
    u64 w[W] = {};
    void set(int v) { w[v >> 6] |= 1ULL << (v & 63); }
    void reset(int v) { w[v >> 6] &= ~(1ULL << (v & 63)); }
    bool any() const { return w[0] || w[1]; }
    int count() const { return __builtin_popcountll(w[0]) + __builtin_popcountll(w[1]); }
    int first() const { return w[0] ? __builtin_ctzll(w[0]) : w[1] ? 64 + __builtin_ctzll(w[1]) : -1; }
    VSet operator&(const VSet &o) const { return {{w[0] & o.w[0], w[1] & o.w[1]}}; }
    VSet operator|(const VSet &o) const { return {{w[0] | o.w[0], w[1] | o.w[1]}}; }
    VSet minus(const VSet &o) const { return {{w[0] & ~o.w[0], w[1] & ~o.w[1]}}; }
};

const int LIMIT = 1000;
vector<VSet> adj;
int found;

// Returns false once more than LIMIT maximal cliques were found (stop everything).
bool bk(VSet P, VSet X) {
    if (!P.any() && !X.any()) return ++found <= LIMIT;
    int pivot = -1, best = -1;
    VSet PX = P | X;
    for (int u = PX.first(); u != -1; PX.reset(u), u = PX.first()) {
        int c = (P & adj[u]).count();
        if (c > best) best = c, pivot = u;
    }
    VSet cand = P.minus(adj[pivot]);
    for (int v = cand.first(); v != -1; cand.reset(v), v = cand.first()) {
        if (!bk(P & adj[v], X & adj[v])) return false;
        P.reset(v), X.set(v);
    }
    return true;
}

int main() {
    int n, m;
    while (scanf("%d %d", &n, &m) == 2) {
        adj.assign(n, VSet());
        for (int i = 0; i < m; ++i) {
            int a, b;
            scanf("%d %d", &a, &b);
            --a, --b;                                    // 1-based input, 0-based bit positions
            adj[a].set(b), adj[b].set(a);
        }
        VSet P;
        for (int v = 0; v < n; ++v) P.set(v);
        found = 0;
        if (bk(P, VSet())) printf("%d\n", found);
        else puts("Too many maximal sets of friends.");
    }
    return 0;
}
