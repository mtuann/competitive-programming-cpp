// Brute force for TFIELD (VOI 2015, Ruộng bậc thang): for small m only.
// Differs from tfield.cpp on purpose: polygon areas by a triangle fan from vertex 0 (not the
// shoelace sum), every segment of sorted rings and every colour 1..m tried directly (not only the
// colours present), and a segment's area taken as a difference of two nested polygon areas.
// O(m^3 + sum n_i). Prints the area with one decimal (the doubled area is an integer).
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

typedef __int128 i128;

string show(i128 x) {
    if (x == 0) return "0";
    string s;
    while (x > 0) s += char('0' + (int)(x % 10)), x /= 10;
    reverse(s.begin(), s.end());
    return s;
}

int main() {
    int m, k;
    cin >> m >> k;
    vector<pair<i128, int>> poly(m);  // (doubled area, colour)
    for (int i = 0; i < m; ++i) {
        int n, c;
        cin >> n >> c;
        vector<long long> x(n), y(n);
        for (int j = 0; j < n; ++j) cin >> x[j] >> y[j];
        i128 twice = 0;
        for (int j = 1; j + 1 < n; ++j)
            twice += (i128)(x[j] - x[0]) * (y[j + 1] - y[0]) - (i128)(y[j] - y[0]) * (x[j + 1] - x[0]);
        if (twice < 0) twice = -twice;
        poly[i] = {twice, c};
    }
    sort(poly.begin(), poly.end());
    i128 best = 0;
    for (int l = 0; l < m; ++l)
        for (int r = l; r < m; ++r) {
            // rings l..r cover the area between polygon l-1 (exclusive) and polygon r
            i128 area = poly[r].first - (l ? poly[l - 1].first : 0);
            for (int c = 1; c <= m; ++c) {
                int recolour = 0;
                for (int i = l; i <= r; ++i) recolour += poly[i].second != c;
                if (recolour <= k) best = max(best, area);
            }
        }
    cout << show(best / 2) << '.' << (best % 2 ? '5' : '0') << '\n';
    return 0;
}
