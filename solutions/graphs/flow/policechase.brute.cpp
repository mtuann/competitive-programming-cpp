// Brute force for CSES Police Chase: try every vertex set S with 1 in S and n not in S, count the streets with
// exactly one end in S, keep the smallest; print that count and those streets. O(2^n * m): n <= 16 only.
// (Closing the crossing streets of S disconnects 1 from n, and any closed set that disconnects them contains all
// crossing streets of S = the part reachable from 1, so the minimum is over such S.)
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> a(m), b(m);
    for (int i = 0; i < m; ++i) cin >> a[i] >> b[i], --a[i], --b[i];
    int best = -1, bestS = 0;
    for (int s = 0; s < (1 << n); ++s) {
        if (!(s & 1) || (s >> (n - 1) & 1)) continue;
        int cut = 0;
        for (int i = 0; i < m; ++i)
            if ((s >> a[i] & 1) != (s >> b[i] & 1)) ++cut;
        if (best < 0 || cut < best) best = cut, bestS = s;
    }
    cout << best << '\n';
    for (int i = 0; i < m; ++i)
        if ((bestS >> a[i] & 1) != (bestS >> b[i] & 1)) cout << a[i] + 1 << ' ' << b[i] + 1 << '\n';
}
