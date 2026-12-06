// Brute force for CSES 1737 Range Queries and Copies: a list of plain arrays; a copy duplicates the whole array,
// a sum walks the range. O(nq) time and memory.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<vector<long long>> arrays(1, vector<long long>(n + 1, 0));
    for (int i = 1; i <= n; ++i) cin >> arrays[0][i];
    while (q--) {
        int type, k;
        cin >> type >> k;
        vector<long long>& a = arrays[k - 1];
        if (type == 1) {
            int pos;
            long long x;
            cin >> pos >> x;
            a[pos] = x;
        } else if (type == 2) {
            int l, r;
            cin >> l >> r;
            long long s = 0;
            for (int i = l; i <= r; ++i) s += a[i];
            cout << s << '\n';
        } else {
            vector<long long> copy = a;
            arrays.push_back(copy);
        }
    }
    return 0;
}
