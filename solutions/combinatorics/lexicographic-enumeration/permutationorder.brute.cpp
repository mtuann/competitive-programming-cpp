// Brute force for CSES Permutation Order: walk std::next_permutation from the identity, counting ranks
// from 1. Small n only (n <= 8: at most 40320 steps per query).
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        int type, n;
        cin >> type >> n;
        vector<int> p(n);
        iota(p.begin(), p.end(), 1);
        if (type == 1) {
            long long k;
            cin >> k;
            for (long long s = 1; s < k; ++s) next_permutation(p.begin(), p.end());
            for (int i = 0; i < n; ++i) cout << p[i] << (i + 1 < n ? ' ' : '\n');
        } else {
            vector<int> q(n);
            for (int& x : q) cin >> x;
            long long k = 1;
            while (p != q) next_permutation(p.begin(), p.end()), ++k;
            cout << k << '\n';
        }
    }
    return 0;
}
