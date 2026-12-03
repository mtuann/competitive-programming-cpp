// Brute force for CSES Hamming Distance (input "n k" then n bit strings): compare every pair character by
// character, O(n^2 k), no packing, no early exit. Fine for the small and edge tests only.
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<string> v(n);
    for (auto& s : v) cin >> s;
    int best = k;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            int d = 0;
            for (int c = 0; c < k; ++c) d += v[i][c] != v[j][c];
            if (d < best) best = d;
        }
    cout << best << '\n';
    return 0;
}
