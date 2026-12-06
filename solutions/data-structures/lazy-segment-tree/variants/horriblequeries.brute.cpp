// Brute force for SPOJ HORRIBLE: a plain array per test case, add to and sum over a[p..q] element by element.
// O(n * C) per test case: too slow for the real limits, but obviously correct, so we trust it on small tests.
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int main() {
    int tc;
    cin >> tc;
    while (tc--) {
        int n, c;
        cin >> n >> c;
        vector<long long> a(n + 1, 0);
        while (c--) {
            int type, p, q;
            cin >> type >> p >> q;
            if (p > q) swap(p, q);
            if (type == 0) {
                long long v;
                cin >> v;
                for (int i = p; i <= q; ++i) a[i] += v;
            } else {
                long long s = 0;
                for (int i = p; i <= q; ++i) s += a[i];
                cout << s << '\n';
            }
        }
    }
    return 0;
}
