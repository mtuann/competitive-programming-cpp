// Brute force for CSES 1729 Stick Game: Sprague-Grundy values sg[x] = mex of sg[x - p] (a different
// computation than the win/lose bit), then W exactly when sg[x] != 0. O(n k) with a fresh mex set per x.
#include <iostream>
#include <set>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> p(k);
    for (int& x : p) cin >> x;
    vector<int> sg(n + 1, 0);
    for (int x = 1; x <= n; ++x) {
        set<int> seen;
        for (int s : p)
            if (s <= x) seen.insert(sg[x - s]);
        while (seen.count(sg[x])) ++sg[x];
        cout << (sg[x] ? 'W' : 'L');
    }
    cout << '\n';
    return 0;
}
