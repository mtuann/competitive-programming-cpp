// Brute force for SPOJ ORDERSET: keep the set as a sorted vector without duplicates.
// O(Q * size) time; for small tests only. Portable (no PBDS).
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int q;
    cin >> q;
    vector<int> s;  // sorted, unique
    while (q--) {
        char type;
        int x;
        cin >> type >> x;
        auto it = lower_bound(s.begin(), s.end(), x);
        if (type == 'I') {
            if (it == s.end() || *it != x) s.insert(it, x);
        } else if (type == 'D') {
            if (it != s.end() && *it == x) s.erase(it);
        } else if (type == 'K') {
            if (x < 1 || x > (int)s.size()) cout << "invalid\n";
            else cout << s[x - 1] << '\n';
        } else {
            cout << (it - s.begin()) << '\n';  // values < x
        }
    }
    return 0;
}
