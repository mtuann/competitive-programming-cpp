// Brute force for Codeforces 1608B Build the Permutation: try every permutation (n <= 8) and print the
// first one with exactly a local maxima and b local minima, or -1 when none exists.
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        int n, a, b;
        cin >> n >> a >> b;
        vector<int> p(n);
        iota(p.begin(), p.end(), 1);
        bool found = false;
        do {
            int peaks = 0, valleys = 0;
            for (int i = 1; i + 1 < n; ++i) {
                peaks += p[i - 1] < p[i] && p[i] > p[i + 1];
                valleys += p[i - 1] > p[i] && p[i] < p[i + 1];
            }
            if (peaks == a && valleys == b) {
                found = true;
                break;
            }
        } while (next_permutation(p.begin(), p.end()));
        if (!found) {
            cout << -1 << '\n';
            continue;
        }
        for (int i = 0; i < n; ++i) cout << p[i] << (i + 1 < n ? ' ' : '\n');
    }
    return 0;
}
