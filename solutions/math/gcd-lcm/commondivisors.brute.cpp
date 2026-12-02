// Brute force for CSES 1081 Common Divisors: the largest gcd over all pairs, O(n^2) gcd calls.
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> x(n);
    for (int &v : x) cin >> v;
    int best = 0;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) best = max(best, gcd(x[i], x[j]));
    cout << best << '\n';
    return 0;
}
