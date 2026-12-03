// Brute force for Knuth Division: try every first cut of every piece, with no table and no window
// (exponential: Catalan-many cut trees). Independent of the Knuth window. Only for n <= 9.
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

vector<long long> x;

long long best(int l, int r) {  // cheapest way to cut x[l..r] (0-based, closed) into single elements
    if (l == r) return 0;
    long long s = 0, res = LLONG_MAX;
    for (int i = l; i <= r; ++i) s += x[i];
    for (int k = l; k < r; ++k) res = min(res, s + best(l, k) + best(k + 1, r));
    return res;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    x.resize(n);
    for (auto &v : x) cin >> v;
    cout << best(0, n - 1) << '\n';
    return 0;
}
