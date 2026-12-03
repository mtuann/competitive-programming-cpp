// Brute force for AOJ GRL_6_A Maximum Flow: by max-flow min-cut the answer is the cheapest cut. Try every vertex
// set S with the source 0 in S and the sink |V| - 1 not in S; add the capacities of the edges u -> v with u in S,
// v not in S. O(2^|V| * |E|): small inputs only (|V| <= 16). Vertices are 0-based as in the statement.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> u(m), v(m);
    vector<long long> c(m);
    for (int i = 0; i < m; ++i) cin >> u[i] >> v[i] >> c[i];
    long long best = -1;
    for (int s = 0; s < (1 << n); ++s) {
        if (!(s & 1) || (s >> (n - 1) & 1)) continue;
        long long cut = 0;
        for (int i = 0; i < m; ++i)
            if ((s >> u[i] & 1) && !(s >> v[i] & 1)) cut += c[i];
        if (best < 0 || cut < best) best = cut;
    }
    cout << best << '\n';
}
