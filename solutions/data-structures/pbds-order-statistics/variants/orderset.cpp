// Problem: ORDERSET - Order Statistic Set
// Judge: SPOJ
// Source URL: https://www.spoj.com/problems/ORDERSET/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pbds-order-statistics/orderset/
// Idea: no PBDS, offline. Read all operations first and compress the values of I and D (the only values that
// can ever be in the set). A Fenwick tree over the compressed values holds 1 for every value in the set, plus a
// bool array for "present" (so duplicate inserts and absent deletes do nothing). C x is the prefix count of the
// compressed values < x (lower_bound); K k is the Fenwick binary-lifting descent, "invalid" when k > size.
// Complexity: O(Q log Q) time, O(Q) memory; portable to any compiler.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int q;
    cin >> q;
    vector<char> type(q);
    vector<int> arg(q);
    vector<int> vals;
    for (int i = 0; i < q; ++i) {
        cin >> type[i] >> arg[i];
        if (type[i] == 'I' || type[i] == 'D') vals.push_back(arg[i]);
    }
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int m = (int)vals.size();

    vector<int> bit(m + 1, 0);
    vector<char> present(m + 1, 0);
    auto add = [&](int i, int d) {
        for (; i <= m; i += i & -i) bit[i] += d;
    };
    auto prefix = [&](int i) {
        int s = 0;
        for (; i > 0; i -= i & -i) s += bit[i];
        return s;
    };
    int LOG = 1;
    while ((1 << LOG) <= m) ++LOG;

    string out;
    int size = 0;
    for (int i = 0; i < q; ++i) {
        int x = arg[i];
        if (type[i] == 'I' || type[i] == 'D') {
            int id = int(lower_bound(vals.begin(), vals.end(), x) - vals.begin()) + 1;
            if (type[i] == 'I' && !present[id]) {
                present[id] = 1;
                add(id, 1);
                ++size;
            } else if (type[i] == 'D' && present[id]) {
                present[id] = 0;
                add(id, -1);
                --size;
            }
        } else if (type[i] == 'K') {
            if (x > size) {
                out += "invalid\n";
            } else {
                int p = 0, r = x;
                for (int step = 1 << (LOG - 1); step > 0; step >>= 1) {
                    if (p + step <= m && bit[p + step] < r) {
                        p += step;
                        r -= bit[p];
                    }
                }
                out += to_string(vals[p]);  // position p + 1, 0-based index p
                out += '\n';
            }
        } else {  // C x: values in the set that are < x
            int below = int(lower_bound(vals.begin(), vals.end(), x) - vals.begin());
            out += to_string(prefix(below));
            out += '\n';
        }
    }
    cout << out;
    return 0;
}
