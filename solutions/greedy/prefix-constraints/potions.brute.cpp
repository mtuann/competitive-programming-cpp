// Brute force for CF 1526C Potions (n <= 16): try every subset, keep it if the health never drops below 0.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    int best = 0;
    for (int m = 0; m < (1 << n); m++) {
        long long h = 0;
        bool ok = true;
        for (int i = 0; i < n && ok; i++)
            if (m >> i & 1) ok = (h += a[i]) >= 0;
        if (ok) best = max(best, __builtin_popcount(m));
    }
    cout << best << '\n';
    return 0;
}
