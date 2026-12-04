// Brute force for Library Checker Unionfind with Potential: every element keeps a component id and its value
// relative to the component's first member; a new relation between two components rewrites the whole second
// component (O(N) per relation, O(NQ) in total). Obviously correct, far too slow for the limits.
#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 998244353;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> comp(n);
    vector<long long> val(n, 0);  // a_x - a_(reference of comp[x]) mod MOD
    for (int i = 0; i < n; ++i) comp[i] = i;
    while (q--) {
        int t, u, v;
        cin >> t >> u >> v;
        if (t == 0) {
            long long x;
            cin >> x;
            if (comp[u] == comp[v]) {
                cout << (((val[u] - val[v]) % MOD + MOD) % MOD == x ? 1 : 0) << '\n';
            } else {
                // a_y - ref_u = (a_y - ref_v) - val[v] + a_v - ref_u, with a_v = a_u - x
                long long shift = ((val[u] - x - val[v]) % MOD + MOD) % MOD;
                int from = comp[v];
                for (int y = 0; y < n; ++y)
                    if (comp[y] == from) comp[y] = comp[u], val[y] = (val[y] + shift) % MOD;
                cout << 1 << '\n';
            }
        } else {
            if (comp[u] != comp[v]) cout << -1 << '\n';
            else cout << ((val[u] - val[v]) % MOD + MOD) % MOD << '\n';
        }
    }
    return 0;
}
