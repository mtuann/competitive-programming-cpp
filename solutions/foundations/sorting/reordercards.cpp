// AtCoder ABC213 C - Reorder Cards. Deleting the empty rows and columns keeps the order of the others,
// so a card's final row is 1 + the number of distinct card rows smaller than its row: compress the rows
// and the columns separately.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    long long h, w;
    int n;
    cin >> h >> w >> n;
    vector<long long> a(n), b(n);
    for (int i = 0; i < n; ++i) cin >> a[i] >> b[i];

    vector<long long> rows = a, cols = b;
    sort(rows.begin(), rows.end());
    rows.erase(unique(rows.begin(), rows.end()), rows.end());
    sort(cols.begin(), cols.end());
    cols.erase(unique(cols.begin(), cols.end()), cols.end());

    for (int i = 0; i < n; ++i) {
        int r = (int)(lower_bound(rows.begin(), rows.end(), a[i]) - rows.begin()) + 1;
        int c = (int)(lower_bound(cols.begin(), cols.end(), b[i]) - cols.begin()) + 1;
        cout << r << ' ' << c << '\n';
    }
    return 0;
}
