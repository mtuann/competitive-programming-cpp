// Brute force for Stick Lengths: try every target length x between the smallest and the largest stick
// (small values only) and keep the cheapest. Shares nothing with the median argument.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> p(n);
    for (auto &x : p) cin >> x;
    long long lo = *min_element(p.begin(), p.end()), hi = *max_element(p.begin(), p.end());
    long long best = -1;
    // values far apart (edge cases with 1e9): only the stick lengths themselves and their neighbours
    vector<long long> cand;
    if (hi - lo <= 100000) {
        for (long long x = lo; x <= hi; ++x) cand.push_back(x);
    } else {
        for (long long v : p) for (long long d = -1; d <= 1; ++d) cand.push_back(v + d);
    }
    for (long long x : cand) {
        long long c = 0;
        for (long long v : p) c += v > x ? v - x : x - v;
        if (best < 0 || c < best) best = c;
    }
    cout << best << '\n';
    return 0;
}
