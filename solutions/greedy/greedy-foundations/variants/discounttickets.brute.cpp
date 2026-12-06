// Brute force for ABC141 D Powerful Discount Tickets: try every way to split the M tickets among the
// N items (all compositions, unused tickets allowed) and price each item as floor(A / 2^Y) directly.
// No heap, no "most expensive first". Small inputs only (N <= 4, M <= 8).
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int n, m;
vector<long long> a;
long long best;

long long priced(long long x, int y) {
    for (int k = 0; k < y && x > 0; ++k) x /= 2;  // floor(x / 2^y) without shifting past 63 bits
    return x;
}

void go(int i, int left, long long cost) {
    if (i == n) {
        best = min(best, cost);
        return;
    }
    for (int y = 0; y <= left; ++y) go(i + 1, left - y, cost + priced(a[i], y));
}

int main() {
    cin >> n >> m;
    a.resize(n);
    for (auto &v : a) cin >> v;
    best = -1ULL >> 1;
    go(0, m, 0);
    cout << best << '\n';
    return 0;
}
