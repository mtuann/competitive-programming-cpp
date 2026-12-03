// Brute force for Library Checker line_add_get_min: keep every line in a vector, scan all of them per query
// (O(N + Q) per query), values in __int128. Independent of the hull.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<pair<long long, long long>> lines(n);
    for (auto &[a, b] : lines) cin >> a >> b;
    while (q--) {
        int t;
        cin >> t;
        if (t == 0) {
            long long a, b;
            cin >> a >> b;
            lines.push_back({a, b});
        } else {
            long long p;
            cin >> p;
            __int128 best = 0;
            bool first = true;
            for (auto [a, b] : lines) {
                __int128 v = (__int128)a * p + b;
                if (first || v < best) best = v, first = false;
            }
            cout << (long long)best << '\n';
        }
    }
    return 0;
}
