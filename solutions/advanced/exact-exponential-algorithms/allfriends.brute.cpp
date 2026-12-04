// Brute force for Kattis "All Friends" (n <= 16 per instance): every subset of people is tested for being a set of
// friends (a clique) and for maximality (no outsider is a friend of everyone in it).
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    while (scanf("%d %d", &n, &m) == 2) {
        vector<unsigned> adj(n, 0);
        for (int i = 0; i < m; ++i) {
            int a, b;
            scanf("%d %d", &a, &b);
            --a, --b;
            adj[a] |= 1u << b, adj[b] |= 1u << a;
        }
        long long count = 0;
        for (unsigned s = 1; s < (1u << n); ++s) {
            bool clique = true;
            for (int v = 0; v < n && clique; ++v)
                if ((s >> v & 1) && (s & ~(1u << v) & ~adj[v])) clique = false;
            if (!clique) continue;
            bool maximal = true;
            for (int v = 0; v < n && maximal; ++v)
                if (!(s >> v & 1) && (s & ~adj[v]) == 0) maximal = false;
            count += maximal;
        }
        if (count > 1000) puts("Too many maximal sets of friends.");
        else printf("%lld\n", count);
    }
    return 0;
}
