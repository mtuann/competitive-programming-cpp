// Brute force for Luogu P3369: a sorted vector; insert / erase by shifting, rank and k-th by index, O(n^2).
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a;
    while (n--) {
        int opt;
        long long x;
        cin >> opt >> x;
        auto lo = lower_bound(a.begin(), a.end(), x);
        if (opt == 1) a.insert(upper_bound(a.begin(), a.end(), x), x);
        else if (opt == 2) { if (lo != a.end() && *lo == x) a.erase(lo); }
        else if (opt == 3) cout << (lo - a.begin()) + 1 << '\n';
        else if (opt == 4) cout << a[x - 1] << '\n';
        else if (opt == 5) cout << *prev(lo) << '\n';
        else cout << *upper_bound(a.begin(), a.end(), x) << '\n';
    }
    return 0;
}
