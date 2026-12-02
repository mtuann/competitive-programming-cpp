// Brute force for Planets Queries I: no jump table.
// Walk from x one teleport at a time, remembering when each planet was first seen. Once a planet repeats,
// the walk is periodic: skip whole turns of the cycle with k mod (cycle length). O(n) per query.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> t(n + 1);
    for (int v = 1; v <= n; ++v) cin >> t[v];
    while (q--) {
        int x;
        long long k;
        cin >> x >> k;
        vector<long long> seen(n + 1, -1);
        long long step = 0;
        while (step < k && seen[x] < 0) {
            seen[x] = step;
            x = t[x];
            ++step;
        }
        if (step < k) {  // x was seen at time seen[x]: the walk repeats every (step - seen[x]) teleports
            long long period = step - seen[x];
            long long left = (k - step) % period;
            while (left--) x = t[x];
        }
        cout << x << '\n';
    }
    return 0;
}
