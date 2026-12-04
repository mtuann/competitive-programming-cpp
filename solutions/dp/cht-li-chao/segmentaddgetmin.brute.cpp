// Brute force for Library Checker segment_add_get_min: keep every segment, scan all of them per query
// (O(N + Q) per query), values in __int128. Independent of the Li Chao tree and of the compression.
#include <iostream>
#include <tuple>
#include <vector>
using namespace std;

int main() {
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<tuple<long long, long long, long long, long long>> segs(n);
    for (auto &[l, r, a, b] : segs) cin >> l >> r >> a >> b;
    while (q--) {
        int t;
        cin >> t;
        if (t == 0) {
            long long l, r, a, b;
            cin >> l >> r >> a >> b;
            segs.push_back({l, r, a, b});
        } else {
            long long p;
            cin >> p;
            bool found = false;
            __int128 best = 0;
            for (auto [l, r, a, b] : segs) {
                if (p < l || p >= r) continue;  // [l, r) is half-open
                __int128 v = (__int128)a * p + b;
                if (!found || v < best) best = v, found = true;
            }
            if (found) cout << (long long)best << '\n';
            else cout << "INFINITY\n";
        }
    }
    return 0;
}
