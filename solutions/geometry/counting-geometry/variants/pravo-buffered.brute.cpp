// Brute force for VN SPOJ PRAVO: try every triple of points and test the three dot products at
// its corners in __int128 (a right angle at a corner means a zero dot product; distinct points, so
// a collinear triple never has one). O(n^3): small inputs only.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> x(n), y(n);
    for (int i = 0; i < n; ++i) cin >> x[i] >> y[i];
    auto right_at = [&](int a, int b, int c) {
        __int128 d = (__int128)(x[b] - x[a]) * (x[c] - x[a]) + (__int128)(y[b] - y[a]) * (y[c] - y[a]);
        return d == 0;
    };
    long long count = 0;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            for (int k = j + 1; k < n; ++k)
                if (right_at(i, j, k) || right_at(j, i, k) || right_at(k, i, j)) ++count;
    cout << count << '\n';
}
