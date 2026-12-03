// Brute force for CF 706D Vasiliy's Multiset: keep the multiset in a vector, scan it for every query.
// O(q * size) time; for small tests only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int q;
    cin >> q;
    vector<int> a = {0};
    while (q--) {
        char type;
        int x;
        cin >> type >> x;
        if (type == '+') a.push_back(x);
        else if (type == '-') a.erase(find(a.begin(), a.end(), x));  // one occurrence
        else {
            int best = 0;
            for (int y : a) best = max(best, x ^ y);
            cout << best << '\n';
        }
    }
    return 0;
}
