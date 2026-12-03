// Brute force for VNOJ C11XU: try every choice of envelopes (from each pair 2k-1, 2k take none,
// the first or the second: 3^(N/4) choices) and keep it when no nonempty subset of the chosen
// envelopes has every coin type an even number of times. That test is done directly: enumerate
// every nonempty subset of the chosen envelopes and count the types. Small inputs only (N <= 20).
#include <algorithm>
#include <iostream>
#include <map>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> a(n);
    for (int &x : a) cin >> x;
    int groups = n / 4;
    int best = 0;
    int total = 1;
    for (int g = 0; g < groups; ++g) total *= 3;
    for (int code = 0; code < total; ++code) {
        vector<int> chosen;  // envelope ids 0..n/2-1
        int t = code;
        for (int g = 0; g < groups; ++g, t /= 3)
            if (t % 3) chosen.push_back(2 * g + (t % 3 - 1));
        int c = (int)chosen.size();
        bool ok = true;
        for (int sub = 1; sub < (1 << c) && ok; ++sub) {
            map<int, int> cnt;
            for (int i = 0; i < c; ++i)
                if (sub >> i & 1) {
                    ++cnt[a[2 * chosen[i]]];
                    ++cnt[a[2 * chosen[i] + 1]];
                }
            bool all_even = true;
            for (auto [type, k] : cnt) all_even = all_even && k % 2 == 0;
            if (all_even) ok = false;
        }
        if (ok) best = max(best, 2 * c);
    }
    cout << best << '\n';
    return 0;
}
