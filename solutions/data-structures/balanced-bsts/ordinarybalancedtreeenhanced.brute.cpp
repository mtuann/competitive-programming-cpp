// Brute force for Luogu P6136: a sorted vector; insert / erase by shifting, rank and k-th by index, O((n + m)^2).
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    sort(a.begin(), a.end());
    long long last = 0, total = 0;
    while (m--) {
        int opt;
        long long x;
        cin >> opt >> x;
        x ^= last;
        auto lo = lower_bound(a.begin(), a.end(), x);
        if (opt == 1) a.insert(upper_bound(a.begin(), a.end(), x), x);
        else if (opt == 2) a.erase(lo);
        else {
            if (opt == 3) last = (lo - a.begin()) + 1;
            else if (opt == 4) last = a[x - 1];
            else if (opt == 5) last = *prev(lo);
            else last = *upper_bound(a.begin(), a.end(), x);
            total ^= last;
        }
    }
    cout << total << '\n';
    return 0;
}
