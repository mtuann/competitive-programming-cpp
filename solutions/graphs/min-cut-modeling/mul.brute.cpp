// Brute force for MUL (N <= 20): try every set S of smashed labels and simulate the smashing.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    long long best = 0;  // smashing everything (or nothing useful) keeps the empty set: 0
    for (int mask = 0; mask < (1 << n); ++mask) {
        vector<bool> broken(n + 1, false);
        for (int x = 1; x <= n; ++x)
            if (mask >> (x - 1) & 1)
                for (int y = x; y <= n; y += x) broken[y] = true;
        long long sum = 0;
        for (int i = 1; i <= n; ++i)
            if (!broken[i]) sum += a[i];
        best = max(best, sum);
    }
    cout << best << '\n';
    return 0;
}
