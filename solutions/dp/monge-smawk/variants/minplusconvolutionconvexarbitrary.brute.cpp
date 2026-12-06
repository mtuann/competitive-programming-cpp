// Brute force for Min Plus Convolution (Convex and Arbitrary): the definition, every pair (i, j), O(nm).
#include <climits>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> a(n), b(m), c(n + m - 1, LLONG_MAX);
    for (auto& x : a) cin >> x;
    for (auto& x : b) cin >> x;
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < m; ++j) c[i + j] = min(c[i + j], a[i] + b[j]);
    for (int k = 0; k < n + m - 1; ++k) cout << c[k] << (k + 2 == n + m ? '\n' : ' ');
    return 0;
}
