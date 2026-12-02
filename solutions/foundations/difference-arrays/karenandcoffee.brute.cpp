// Brute force for Codeforces 816B - Karen and Coffee: for every asked temperature, count the recipes
// that contain it. O(q * (b - a + 1) * n): too slow for the real limits, obviously correct on small tests.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, k, q;
    cin >> n >> k >> q;
    vector<int> l(n), r(n);
    for (int i = 0; i < n; ++i) cin >> l[i] >> r[i];
    while (q--) {
        int a, b;
        cin >> a >> b;
        int answer = 0;
        for (int t = a; t <= b; ++t) {
            int cover = 0;
            for (int i = 0; i < n; ++i) {
                if (l[i] <= t && t <= r[i]) ++cover;
            }
            if (cover >= k) ++answer;
        }
        cout << answer << '\n';
    }
    return 0;
}
