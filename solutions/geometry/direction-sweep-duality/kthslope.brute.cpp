// Brute force for Luogu P4479: list every slope as an exact fraction dy / dx (dx > 0), sort, print floor of the k-th.
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

using ll = long long;

int main() {
    ll n, k;
    cin >> n >> k;
    vector<pair<ll, ll>> p(n), s;
    for (auto &[x, y] : p) cin >> x >> y;
    for (auto &a : p)
        for (auto &b : p)
            if (a.first < b.first) s.push_back({b.second - a.second, b.first - a.first});
    sort(s.begin(), s.end(), [](const pair<ll, ll> &a, const pair<ll, ll> &b) {
        return (__int128)a.first * b.second > (__int128)b.first * a.second;
    });
    auto [dy, dx] = s[k - 1];
    ll q = dy / dx;
    if (dy % dx != 0 && dy < 0) --q;  // C++ rounds toward zero
    cout << q << '\n';
    return 0;
}
