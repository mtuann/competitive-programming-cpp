// Brute force for VN SPOJ QBFLOWER: try every subset of the M boys and keep the smallest one whose
// lists cover all N girls. O(2^M * M): small inputs only (M <= 16).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> a(m), b(m);
    for (int i = 0; i < m; ++i) cin >> a[i] >> b[i];
    int best = -1;
    for (int s = 0; s < (1 << m); ++s) {
        vector<char> got(n + 1, 0);
        int cnt = 0;
        for (int i = 0; i < m; ++i)
            if (s >> i & 1) got[a[i]] = got[b[i]] = 1, ++cnt;
        bool all = true;
        for (int g = 1; g <= n; ++g) all = all && got[g];
        if (all && (best < 0 || cnt < best)) best = cnt;
    }
    cout << best << '\n';
}
